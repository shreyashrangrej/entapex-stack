import { hasMobile, labelOf, type StackConfig, stackSummary } from "@entapex/stack-config";
import { envFiles, exampleFile, localFile, missingValues } from "./env";
import { deploySection, hostingFiles } from "./hosting";
import { pluginDirsFor, type Source, vendorDirs } from "./plugins";
import { skillFiles, skillsDirs, webPages } from "./skills";
import { autopilotWorkflows } from "./workflows";

/** Files whose content depends on the answers, written after the template layers. */
export function generatedFiles(
  config: StackConfig,
  cliVersion: string,
  marketplace: Source,
): Map<string, string> {
  const files = new Map<string, string>();
  const has = (agent: StackConfig["agents"][number]) => config.agents.includes(agent);
  const web = config.platforms.includes("web");
  const mobile = hasMobile(config);

  files.set(
    "entapex.json",
    `${JSON.stringify({ createdWith: `entapex-stack@${cliVersion}`, stack: config }, null, 2)}\n`,
  );

  const stackModule = stackTs(config);
  if (web) files.set("apps/web/lib/stack.ts", stackModule);
  if (mobile) files.set("apps/mobile/lib/stack.ts", stackModule);

  for (const file of envFiles(config)) {
    files.set(`${file.dir}/.env.example`, exampleFile(file));
    files.set(`${file.dir}/.env`, localFile(file));
  }

  for (const [path, content] of autopilotWorkflows(config, marketplace)) files.set(path, content);
  for (const [path, content] of hostingFiles(config)) files.set(path, content);
  files.set("README.md", readme(config));
  files.set("AGENTS.md", agentsMd(config));
  for (const [path, content] of skillFiles(config)) files.set(path, content);
  if (has("claude-code")) files.set("CLAUDE.md", "@AGENTS.md\n");
  if (has("gemini")) files.set("GEMINI.md", "@AGENTS.md\n");
  if (has("copilot")) files.set(".github/copilot-instructions.md", pointerMd(config));
  if (has("cursor")) {
    files.set(
      ".cursor/rules/project.mdc",
      `---\ndescription: Project rules for ${config.name}\nalwaysApply: true\n---\n\n${pointerMd(config)}`,
    );
  }
  return files;
}

function stackTs(config: StackConfig): string {
  const rows = stackSummary(config)
    .map(([label, value]) => `    [${JSON.stringify(label)}, ${JSON.stringify(value)}],`)
    .join("\n");
  return `// Written by entapex-stack from entapex.json. Safe to edit.
export const stack = {
  name: ${JSON.stringify(config.name)},
  summary: [
${rows}
  ],
} as const;
`;
}

/** "Better Auth", "Clerk", …: only asked for stacks with a backend, which always have auth. */
function authLabel(config: StackConfig): string {
  return labelOf("auth", config.auth ?? "");
}

function serverLine(config: StackConfig): string {
  const auth = authLabel(config);
  if (config.backend === "drizzle")
    return `Hono API server on http://localhost:4000: tRPC at /api/trpc, sign-in with ${auth}${config.auth === "better-auth" ? " at /api/auth" : ""}`;
  if (config.backend === "supabase")
    return "The Supabase project: `supabase/migrations` (tables and row-level security), `supabase/config.toml`";
  return `Convex functions in \`convex/\` (schema, queries, mutations) and ${auth} setup`;
}

function mapRows(config: StackConfig): [string, string][] {
  const rows: [string, string][] = [];
  if (config.platforms.includes("web"))
    rows.push([
      "`apps/web`",
      "Next.js (App Router), Tailwind and shadcn/ui on http://localhost:3000",
    ]);
  if (hasMobile(config))
    rows.push(["`apps/mobile`", `Expo (React Native) app for ${mobileNames(config)}`]);
  if (config.backend !== "none") rows.push(["`apps/server`", serverLine(config)]);
  if (config.backend === "drizzle") {
    rows.push(
      [
        "`packages/db`",
        "Drizzle schema (`src/schema`), migrations (`drizzle/`), Postgres or local PGlite",
      ],
      ["`packages/auth`", `${authLabel(config)} on the server: who is calling the API`],
      ["`packages/api`", "tRPC routers. Apps import only the `AppRouter` type"],
    );
  }
  if (config.backend === "supabase") {
    rows.push(
      ["`packages/db`", "Database types (`src/database.types.ts`, from `supabase gen types`)"],
      ["`packages/api`", "Typed queries both apps share, one file per feature"],
    );
  }
  rows.push(["`packages/tsconfig`", "Shared TypeScript settings"]);
  rows.push(["`entapex.json`", "The stack you picked when the project was created"]);
  return rows;
}

/** "Android", "iOS" or "Android and iOS": the platforms apps/mobile is built for. */
function mobileNames(config: StackConfig): string {
  return [
    config.platforms.includes("android") && "Android",
    config.platforms.includes("ios") && "iOS",
  ]
    .filter(Boolean)
    .join(" and ");
}

/** What people see after signing in. The phone app has the account screen in every layout. */
function signedInScreen(config: StackConfig): string {
  if (config.layout !== "dashboard") return "`components/account.tsx`";
  return `the
  dashboard in \`apps/web/app/(dashboard)\`${hasMobile(config) ? ", and `components/account.tsx` on phones" : ""}`;
}

/** Where the signed-in user and the data come from in the apps. Same files for every stack. */
function appSeams(config: StackConfig): string {
  const apps = [
    config.platforms.includes("web") && "`apps/web`",
    hasMobile(config) && "`apps/mobile`",
  ]
    .filter(Boolean)
    .join(" and ");
  return `Screens in ${apps} never talk to the auth provider or the backend directly. They use:

- \`useSession()\` from \`lib/session\`: the signed-in user and \`signOut\` (${authLabel(config)}).
- \`useSignIn()\` from \`lib/session\`: what the sign-in form calls (email code, Google). The form
  itself is \`components/sign-in-form.tsx\`; the signed-in screen is ${signedInScreen(config)}.
- a data hook per feature in \`hooks/\`, like \`useNotes()\` in \`hooks/use-notes.ts\`.
`;
}

function howItWorks(config: StackConfig): string {
  const nav =
    config.layout === "dashboard"
      ? ", listed in `apps/web/lib/navigation.ts` (the sidebar and the Ctrl+K menu)"
      : "";
  const screens = `${config.layout ? `   - web: \`${webPages(config).pages}/<name>/page.tsx\`${nav}\n` : ""}${hasMobile(config) ? `   - ${mobileNames(config)}: \`apps/mobile/app/<name>.tsx\`\n` : ""}`;
  const name = config.name;
  if (config.backend === "none")
    return `
## How to build

There is no backend: no server, database or sign-in. Everything runs in the apps. Pages and
screens live in:
${screens}`;
  if (config.backend === "drizzle")
    return `
## How a feature flows

New projects only have sign-in; there is no sample feature. \`pnpm gen feature\` writes the
first version of each piece below, so start there. The pieces:

1. **Table** in \`packages/db/src/schema/\`, exported from \`schema/index.ts\`. Then run
   \`pnpm --filter @${name}/db db:generate\` to create the migration. The server applies it on start.
2. **Procedures** in \`packages/api/src/routers/\`, added to \`appRouter\` in \`src/index.ts\`.
   Use \`protectedProcedure\` and always filter by \`ctx.user.id\`.
3. **A data hook** in each app's \`hooks/\` calls them with \`useTRPC()\` and TanStack Query.
4. **Screens** use the hook and \`useSession()\`:
${screens}
${appSeams(config)}
Settings for the server live in \`apps/server/.env\` (see \`.env.example\`). Without \`DATABASE_URL\`
the server uses a local PGlite database, so \`pnpm dev\` works with no setup.
`;
  if (config.backend === "supabase")
    return `
## How a feature flows

New projects only have sign-in; there is no sample feature. \`pnpm gen feature\` writes the
first version of each piece below, so start there. The pieces:

1. **Table and policies**: \`pnpm --filter @${name}/server db:new <name>\` creates a migration in
   \`apps/server/supabase/migrations/\`. Create the table, enable row-level security and add
   policies so each user only reaches their own rows. Never edit a migration that has already run.
2. **Types**: \`pnpm --filter @${name}/server db:types\` regenerates \`packages/db/src/database.types.ts\`
   (needs the local stack running). Without Docker, edit that file by hand to match the migration.
3. **Queries** in \`packages/api/src/<name>.ts\`. Row-level security already limits rows
   to the signed-in user, so queries don't filter by user.
4. **A data hook** in each app's \`hooks/\` wraps the queries with TanStack Query.
5. **Screens** use the hook and \`useSession()\`:
${screens}
${appSeams(config)}`;
  return `
## How a feature flows

New projects only have sign-in; there is no sample feature. \`pnpm gen feature\` writes the
first version of each piece below, so start there. The pieces:

1. **Table** in \`apps/server/convex/schema.ts\`, with a \`userId\` field and a \`by_user\` index.
2. **Functions** in \`apps/server/convex/<name>.ts\` (queries and mutations). Start each one with
   \`const userId = await requireUserId(ctx)\` (from \`convex/lib/auth.ts\`) and only touch that
   user's documents. \`pnpm dev\` pushes them and regenerates \`convex/_generated\`.
3. **A data hook** in each app's \`hooks/\` calls them with \`useQuery(api.<name>.list)\` and
   \`useMutation\` from \`convex/react\`. Data updates live; there is nothing to refetch.
4. **Screens** use the hook and \`useSession()\`:
${screens}
${appSeams(config)}
\`pnpm dev\` runs a local Convex deployment (no account needed). Settings for it live in
\`apps/server/.env\`; \`pnpm dev\` copies them into Convex.
`;
}

/** Steps only the user can do (dashboards, keys), for the README. */
function setupSteps(config: StackConfig): string[] {
  const steps: string[] = [];
  const { backend, auth } = config;
  if (backend === "supabase")
    steps.push(
      "Local Supabase runs in Docker: start Docker before `pnpm dev`. Or create a project at https://supabase.com/dashboard, run `pnpm --filter @" +
        config.name +
        "/server exec supabase link` and `db:push`, and put its URL and publishable key in the apps' `.env` files.",
    );
  if (auth === "clerk") {
    steps.push("Create an application at https://dashboard.clerk.com.");
    if (backend === "supabase")
      steps.push(
        "In Clerk, open Integrations → Supabase and turn it on. Then, in Supabase, add Clerk under Authentication → Sign In / Providers → Third-party auth.",
      );
    if (backend === "convex")
      steps.push(
        "In Clerk, open Integrations → Convex and turn it on. It shows the Frontend API URL for `CLERK_JWT_ISSUER_DOMAIN`.",
      );
  }
  if (auth === "workos") {
    steps.push(
      "Create an application at https://dashboard.workos.com. Under Redirects, add `http://localhost:3000/callback`" +
        (hasMobile(config)
          ? " and the phone app's redirect (Expo Go prints it as `exp://…/--/callback`; builds use `" +
            config.name +
            "://callback`)"
          : "") +
        ".",
    );
    if (backend === "supabase")
      steps.push(
        'In WorkOS, add a JWT template with `"role": "authenticated"`. Then, in Supabase, add WorkOS under Authentication → Third-party auth.',
      );
  }
  for (const value of missingValues(config))
    steps.push(`Set \`${value.name}\` in \`${value.file}\` (${value.from}).`);
  return steps;
}

function table(rows: [string, string][], head: [string, string]): string {
  return [
    `| ${head[0]} | ${head[1]} |`,
    "| --- | --- |",
    ...rows.map(([a, b]) => `| ${a} | ${b} |`),
  ].join("\n");
}

function commands(config: StackConfig): [string, string][] {
  const rows: [string, string][] = [
    ["`pnpm dev`", "Run every app"],
    ["`pnpm check`", "Lint and type check everything"],
    ["`pnpm format`", "Format and fix lint issues with Biome"],
    ["`pnpm build`", "Production build"],
  ];
  if (config.backend === "drizzle" || config.backend === "convex")
    rows.push(["`pnpm test:ui`", "Unit tests in Vitest's browser UI, rerun as you save"]);
  if (config.platforms.includes("web"))
    rows.push([
      "`pnpm e2e:ui`",
      "Browser tests in Playwright's UI: run, watch and debug each step",
    ]);
  if (config.backend !== "none")
    rows.push(["`pnpm gen <generator>`", "Generate a feature, table, endpoint, page or screen"]);
  if (config.backend === "drizzle")
    rows.push(["`pnpm api <procedure> [json]`", "Call API procedures on a throwaway database"]);
  if (config.backend === "convex")
    rows.push(["`pnpm api <module.function> [json]`", "Call Convex functions as a test user"]);
  if (config.platforms.includes("android"))
    rows.push([
      `\`pnpm --filter @${config.name}/mobile android\``,
      "Open the app on an Android emulator",
    ]);
  if (config.platforms.includes("ios"))
    rows.push([
      `\`pnpm --filter @${config.name}/mobile ios\``,
      "Open the app on the iOS simulator (a Mac), or scan the QR code with Expo Go",
    ]);
  return rows;
}

function toolsSection(config: StackConfig): string {
  const dirs = skillsDirs(config);
  const backend = config.backend !== "none";
  const skills = [
    ...(backend
      ? [
          ["add-feature", "a whole feature: table, API and screens"],
          ["add-table", "new tables, columns and migrations"],
          ["add-endpoint", "API procedures"],
        ]
      : []),
    ...(config.platforms.includes("web") ? [["add-page", "web pages"]] : []),
    ...(hasMobile(config) ? [["add-screen", `${mobileNames(config)} screens`]] : []),
    ...(backend
      ? [
          [
            "test-api",
            config.backend === "supabase"
              ? "proving row-level security keeps data private"
              : "proving a change works by calling the API with `pnpm api`",
          ],
        ]
      : []),
  ];
  const hookFiles = (
    [
      ["claude-code", "`.claude/settings.json`"],
      ["codex", "`.codex/hooks.json`"],
      ["gemini", "`.gemini/settings.json`"],
      ["cursor", "`.cursor/hooks.json`"],
    ] as const
  )
    .filter(([agent]) => config.agents.includes(agent))
    .map(([, file]) => file);
  const hooks = hookFiles.length
    ? `
Hooks in ${hookFiles.join(", ")} run \`scripts/agent-hooks.mjs\`: edits to generated files
(migrations, the lockfile) are blocked, edited files are formatted, and \`pnpm check\` runs before
you finish, with any errors sent back to you.
`
    : "";
  const generators = `
## Generators

Start new code from a generator so it matches the rest of the project:

\`\`\`bash
pnpm gen feature --args <name> "<fields>"   # table + API + ${[config.platforms.includes("web") && "page", hasMobile(config) && "screen"].filter(Boolean).join(" + ")}
pnpm gen table|endpoint|page|screen --args <name> "<fields>"
\`\`\`

Fields look like \`title:text,body:text?,pinned:boolean\` (types: text, integer, boolean, timestamp).

${proveIt(config)}`;
  return `${backend ? generators : ""}
## Skills

Step-by-step recipes live in ${dirs.map((d) => `\`${d}/\``).join(" and ")}${dirs.length > 1 ? " (the same files; change them together)" : ""}. Read the matching one before you start:

${skills.map(([name, what]) => `- \`${name}\`: ${what}`).join("\n")}
${hooks}`;
}

function proveIt(config: StackConfig): string {
  if (config.backend === "supabase")
    return `Then prove the data stays private: the \`test-api\` skill runs SQL as test users against the
local database (row-level security is what protects each user's rows).
`;
  const where =
    config.backend === "drizzle"
      ? "on a throwaway database as a signed-in test user, with no server to start"
      : "as signed-in test users, against your local Convex deployment (run `pnpm dev` once first)";
  return `Then prove the API works. \`pnpm api\` calls ${config.backend === "drizzle" ? "procedures" : "functions"} ${where}:

\`\`\`bash
pnpm api notes.create '{"title":"Hi"}' notes.list as:other notes.list as:nobody notes.list
\`\`\`
`;
}

const PLUGIN_STEPS: Record<string, [string, string][]> = {
  entapex: [
    ["spec", "turn an idea or `#issue` into `docs/features/<slug>/spec.md`"],
    ["plan", "turn the spec into tasks in `plan.md`"],
    ["build", "do the tasks with the backend, web-ui and mobile-ui subagents"],
    ["verify", "check every acceptance criterion, with evidence in `verify.md`"],
    ["review", "review the change against the spec and these rules"],
  ],
  "entapex-web": [
    ["design", "design rules for web pages"],
    ["check", "open pages in a browser: console errors and screenshots"],
    ["deploy", "deploy to the host in entapex.json (Vercel, Cloudflare Workers or Docker)"],
  ],
  "entapex-android": [
    ["check", "bundle, run on an emulator, Maestro flows"],
    ["build", "EAS builds"],
    ["release", "Google Play tracks"],
    ["ota", "over-the-air updates"],
  ],
  "entapex-git": [
    ["pr", "open a pull request with the criteria and evidence"],
    ["review", "review a pull request and comment on GitHub"],
    ["fix", "answer review comments"],
    ["ci-fix", "fix failing CI"],
    ["merge", "merge when checks pass and the autonomy level allows"],
  ],
  "entapex-test": [
    ["test", "unit tests for changed code"],
    ["e2e", "Playwright and Maestro end-to-end tests"],
    ["coverage", "find untested code"],
    ["flaky", "fix or quarantine flaky tests"],
  ],
  "entapex-release": [
    ["release", "version, changelog, tag and a GitHub release that deploys"],
    ["changelog", "write the changelog"],
    ["monitor", "check a release after it ships"],
    ["rollback", "undo a bad release"],
  ],
  "entapex-autopilot": [
    ["run", "carry an issue from spec to release, within the autonomy level"],
    ["triage", "label and sort new issues"],
    ["deps", "dependency updates"],
    ["audit", "security audit"],
  ],
};

function workflowSection(config: StackConfig): string {
  const claude = config.agents.includes("claude-code");
  const others = vendorDirs(config).length > 0;
  const rows = pluginDirsFor(config).flatMap((plugin) =>
    (PLUGIN_STEPS[plugin] ?? []).map(([step, what]): [string, string] => {
      const names = [claude && `\`/${plugin}:${step}\``, others && `\`${plugin}-${step}\``].filter(
        Boolean,
      );
      return [names.join(" or "), what];
    }),
  );
  const where = [
    claude &&
      "Claude Code runs them as plugin commands (`pnpm agents:install` installs the plugins once per clone)",
    others &&
      `other agents have the same steps as skills in ${vendorDirs(config)
        .map((d) => `\`${d}/\``)
        .join(" and ")}`,
  ]
    .filter(Boolean)
    .join("; ");
  return `
## Workflow

Build features in steps: spec → plan → build → verify → review. Each step writes to
\`docs/features/<slug>/\`, so the next one (or the next agent) can pick it up. ${where.charAt(0).toUpperCase()}${where.slice(1)}.

${table(rows, ["Step", "What it does"])}
`;
}

function agentsMd(config: StackConfig): string {
  const rules = [
    "- **pnpm only.** Never run npm, yarn or bun. Add dependencies with `pnpm add --filter <package> <dep>`.",
  ];
  if (config.platforms.includes("web"))
    rules.push(
      "- **shadcn/ui for web UI.** Add components with `pnpm dlx shadcn@latest add <name>` inside `apps/web`. Don't hand-write primitives that shadcn provides.",
    );
  rules.push(
    "- Lint and format with Biome (`pnpm format`). Don't add ESLint or Prettier.",
    "- Put code that more than one app needs in `packages/*` instead of copying it.",
  );
  return `# ${config.name}: notes for coding agents

${config.name} is a Turborepo created with entapex-stack. The stack choices are recorded in
\`entapex.json\`.

## Rules

${rules.join("\n")}

## Map

${table(mapRows(config), ["Path", "What it is"])}

## Commands

${table(commands(config), ["Command", "What it does"])}
${workflowSection(config)}${howItWorks(config)}${toolsSection(config)}

## Before you finish

Run \`pnpm check\`. It must pass.
`;
}

function pointerMd(config: StackConfig): string {
  return `Read and follow AGENTS.md at the root of this repository before making changes.
It explains how ${config.name} is organized, the rules (pnpm only, Biome, shadcn/ui on web)
and the command that checks your work: \`pnpm check\`.
`;
}

function readme(config: StackConfig): string {
  const devLines = ["pnpm install", "pnpm dev"];
  return `# ${config.name}

Created with [entapex-stack](https://stack.entapex.com).

## Stack

${table(stackSummary(config), ["Part", "Choice"])}

## Develop

Requires Node 22+ and pnpm 12+. This project is pnpm only.

\`\`\`bash
${devLines.join("\n")}
\`\`\`

${table(commands(config), ["Command", "What it does"])}

## Layout

${table(mapRows(config), ["Path", "What it is"])}
${signInSection(config)}${setupSection(config)}${databaseSection(config)}${deploySection(config)}`;
}

/** How sign-in works for the chosen provider: where codes show up, and turning on Google. */
function signInSection(config: StackConfig): string {
  const { auth, backend } = config;
  if (!auth) return "";
  const server =
    backend === "convex"
      ? "`apps/server/.env` (`pnpm dev` copies it into Convex)"
      : "`apps/server/.env`";
  const resend = `To email them instead, add \`RESEND_API_KEY\` (https://resend.com/api-keys) and \`EMAIL_FROM\` (an address on a domain you verified in Resend) to ${server}.`;
  const google = (redirect: string) =>
    `**Continue with Google:** create an OAuth client (Web application) in the Google Cloud console → APIs & Services → Credentials, with the redirect URI \`${redirect}\`. Put its id and secret in ${server} as \`GOOGLE_CLIENT_ID\` and \`GOOGLE_CLIENT_SECRET\`, then restart \`pnpm dev\`. Until then the button explains what's missing.`;
  let body: string;
  if (auth === "better-auth" || auth === "convex-auth") {
    const redirect =
      auth === "convex-auth"
        ? "http://127.0.0.1:3211/api/auth/callback/google"
        : backend === "convex"
          ? "http://localhost:3000/api/auth/callback/google"
          : "http://localhost:4000/api/auth/callback/google";
    const where =
      backend === "convex"
        ? "the Convex logs, which `pnpm dev` shows in its terminal"
        : "the terminal running `pnpm dev`";
    body = `**Email codes:** while developing, codes are printed in ${where}. ${resend} In production an email service is required.

${google(redirect)}`;
  } else if (auth === "supabase-auth") {
    body = `**Email codes:** local Supabase doesn't send real email. Codes land in its test inbox at http://127.0.0.1:54324. For a hosted project, set an SMTP server (for example Resend) under Authentication → Emails → SMTP settings, and the code template from \`apps/server/supabase/templates/sign-in-code.html\` under Magic link.

**Continue with Google:** create an OAuth client in the Google Cloud console with the redirect URI \`http://127.0.0.1:54321/auth/v1/callback\`, put its id and secret in \`apps/server/supabase/.env\` as \`GOOGLE_CLIENT_ID\` and \`GOOGLE_CLIENT_SECRET\`, set \`enabled = true\` under \`[auth.external.google]\` in \`supabase/config.toml\`, and restart Supabase. Hosted projects: Authentication → Sign In / Providers → Google.`;
  } else if (auth === "clerk") {
    body = `In the Clerk dashboard → Configure → User & authentication, make **email address** the only required field, turn on **Email verification code**, and turn on **Google** under SSO connections (development instances use Clerk's shared Google credentials, so there's nothing else to set up). Clerk emails the codes.

Testing: any address with \`+clerk_test\` (for example \`ada+clerk_test@example.com\`) takes the code \`424242\` and gets no email.`;
  } else {
    body = `In the WorkOS dashboard → Authentication, turn on **Magic Auth** (email codes) and **Google OAuth** (staging environments can use WorkOS's demo Google credentials). WorkOS emails the codes; while developing they're also printed in the terminal running \`pnpm dev\`.${hasMobile(config) ? " The phone app's codes go through the backend, which needs `WORKOS_API_KEY`." : ""}`;
  }
  return `
## Sign-in

The apps start with a sign-in form: **Continue with Google**, or **continue with email**, which
sends a one-time code. New emails get an account on their first sign-in. Signed in, you see your
account and a sign-out button; everything else is yours to build.

${body}
`;
}

function setupSection(config: StackConfig): string {
  const steps = setupSteps(config);
  if (!steps.length) return "";
  return `
## Setup

Everything runs locally without accounts except these steps. Until they are done, the apps show
what is missing instead of crashing.

${steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}
`;
}

function databaseSection(config: StackConfig): string {
  if (config.backend === "none") return "";
  if (config.backend === "drizzle")
    return `
## Database

\`pnpm dev\` uses a local PGlite database stored in \`apps/server/.data/pglite\`; nothing to install.

To use ${config.dbHost === "supabase" ? "Supabase" : "Neon"}, create a database, copy its Postgres connection string into
\`apps/server/.env\` as \`DATABASE_URL\`, and restart \`pnpm dev\`. The server applies migrations on start.
`;
  if (config.backend === "convex")
    return `
## Backend

\`pnpm dev\` runs a local Convex deployment on this computer: no account needed. To move it to the
cloud, run \`pnpm --filter @${config.name}/server exec convex login\`, then \`convex deploy\` when you ship.
`;
  return `
## Backend

\`pnpm dev\` starts the local Supabase stack (Docker) and applies \`apps/server/supabase/migrations\`.
Studio runs on http://localhost:54323. Stop it with \`pnpm --filter @${config.name}/server stop\`.
`;
}
