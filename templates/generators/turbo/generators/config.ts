import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { PlopTypes } from "@turbo/gen";
import { backend } from "./backend";
import type { Context, Part } from "./context";
import { names, parseFields } from "./names";
import { pageFile, screenFile } from "./ui";

// Code generators. Agents and people run them the same way:
//
//   pnpm gen feature --args notes "title:text,body:text?,pinned:boolean"
//
// Field types: text, integer, boolean, timestamp. A trailing ? makes a field optional.
// The backend's part (table, API, data hook) is in backend.ts; pages and screens in ui.ts.

const PROMPTS: PlopTypes.PromptQuestion[] = [
  { type: "input", name: "name", message: 'Name, lowercase with dashes (e.g. "notes")' },
  {
    type: "input",
    name: "fields",
    message: 'Fields (e.g. "title:text,body:text?,pinned:boolean")',
    default: "title:text",
  },
];

function generate(parts: Part[], answers: PlopTypes.Answers, root: string): string {
  const created: string[] = [];
  const ctx: Context = {
    root,
    scope: `@${JSON.parse(readFileSync(join(root, "package.json"), "utf8")).name}`,
    stack: JSON.parse(readFileSync(join(root, "entapex.json"), "utf8")).stack,
    n: names(String(answers.name ?? "")),
    fields: parseFields(String(answers.fields ?? "")),
    parts,
    notes: [],
    exists: (path) => existsSync(join(root, path)),
    write: (path, content) => {
      const file = join(root, path);
      if (existsSync(file)) throw new Error(`${path} already exists. Pick another name.`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
      created.push(path);
    },
    edit: (path, change) => {
      const file = join(root, path);
      writeFileSync(file, change(readFileSync(file, "utf8")));
      created.push(path);
    },
    pnpm: (args) => {
      execFileSync("pnpm", args, { cwd: root, stdio: "pipe" });
    },
  };
  const { n } = ctx;
  const web = ctx.exists("apps/web");
  // With the dashboard layout, pages go inside it, so they get its sidebar.
  const dashboard = ctx.exists("apps/web/app/(dashboard)");
  const android = ctx.exists("apps/mobile");

  if (parts.includes("table")) backend.table(ctx);
  if (parts.includes("endpoint")) backend.endpoint(ctx);
  if (parts.includes("page")) {
    if (web) {
      ctx.write(`apps/web/hooks/use-${n.kebab}.ts`, backend.hook(ctx));
      ctx.write(
        `apps/web/app/${dashboard ? "(dashboard)/" : ""}${n.kebab}/page.tsx`,
        pageFile(n, ctx.fields, dashboard),
      );
    } else ctx.notes.push("No apps/web, so no web page.");
  }
  if (parts.includes("screen")) {
    if (android) {
      ctx.write(`apps/mobile/hooks/use-${n.kebab}.ts`, backend.hook(ctx));
      ctx.write(`apps/mobile/app/${n.kebab}.tsx`, screenFile(n, ctx.fields));
    } else ctx.notes.push("No apps/mobile, so no phone screen.");
  }

  try {
    ctx.pnpm(["exec", "biome", "check", "--write", "--no-errors-on-unmatched", ...created]);
  } catch {
    ctx.notes.push("Biome reported issues in the new files. Run pnpm check.");
  }
  backend.finish(ctx);

  const tryIt = parts.includes("endpoint") ? backend.tryIt(ctx) : null;
  const next = [
    parts.includes("page") &&
      web &&
      (dashboard
        ? `add /${n.kebab} to the sidebar in apps/web/lib/navigation.ts`
        : `link /${n.kebab} from the web app`),
    parts.includes("screen") && android && `link /${n.kebab} from the phone app`,
    "run pnpm check",
    tryIt && `try it with ${tryIt}`,
  ].filter(Boolean);
  return [`Wrote ${created.join(", ")}`, ...ctx.notes, `Next: ${next.join(", ")}.`].join("\n");
}

export default function generator(plop: PlopTypes.NodePlopAPI): void {
  const add = (name: string, description: string, parts: Part[]) =>
    plop.setGenerator(name, {
      description,
      prompts: PROMPTS,
      actions: [(answers) => generate(parts, answers ?? {}, plop.getDestBasePath())],
    });

  add("feature", "Table, API, web page and phone screen for a new feature", [
    "table",
    "endpoint",
    "page",
    "screen",
  ]);
  add("table", backend.describe.table, ["table"]);
  add("endpoint", backend.describe.endpoint, ["endpoint"]);
  add("page", "Web page that lists and creates items, with its data hook", ["page"]);
  add("screen", "phone screen that lists and creates items, with its data hook", ["screen"]);
}
