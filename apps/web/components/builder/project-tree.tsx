import { hasMobile, labelOf, type StackConfig } from "@entapex/stack-config";

const SERVER: Partial<Record<StackConfig["backend"], string>> = {
  drizzle: "Hono + tRPC API",
  supabase: "migrations, policies",
  convex: "Convex functions",
};

const PACKAGES: Record<StackConfig["backend"], string[]> = {
  drizzle: ["api", "auth", "db", "tsconfig"],
  supabase: ["api", "db", "tsconfig"],
  convex: ["tsconfig"],
  none: ["tsconfig"],
};

const AGENT_FILES: Record<string, string> = {
  codex: ".codex/",
  cursor: ".cursor/",
  gemini: ".gemini/",
  opencode: "opencode.json",
};

/** A short sketch of the project the command creates. Mirrors the template layers. */
function entries(config: StackConfig): [string, string][] {
  const has = (p: string) => (config.platforms as string[]).includes(p);
  const rows: [string, string][] = [];
  if (has("web"))
    rows.push([
      "apps/web",
      `Next.js + shadcn/ui${config.layout === "dashboard" ? ", dashboard" : ""}`,
    ]);
  if (hasMobile(config)) rows.push(["apps/mobile", "Expo + RN Reusables"]);
  const server = SERVER[config.backend];
  if (server) rows.push(["apps/server", server]);
  rows.push(["packages/", PACKAGES[config.backend].join(", ")]);

  if (config.agents.includes("claude-code"))
    rows.push([".claude/", `${config.plugins.length + 1} plugins, skills, hooks`]);
  const others = config.agents.map((a) => AGENT_FILES[a]).filter(Boolean);
  if (others.length) rows.push([others.join(" "), "skills and rules"]);

  const workflows = ["CI"];
  if (config.backend === "supabase") workflows.push("migrations");
  if (config.plugins.includes("release")) workflows.push("deploys");
  if (config.plugins.includes("autopilot")) workflows.push("agent bots");
  rows.push([".github/", workflows.join(", ")]);

  const readers = config.agents.length > 1 ? "every agent" : labelOf("agents", config.agents[0]);
  rows.push(["AGENTS.md", `read by ${readers}`]);
  return rows;
}

export function ProjectTree({ config }: { config: StackConfig }) {
  const rows = entries(config);
  return (
    <div className="grid gap-1 font-mono text-[12px] leading-5">
      <p className="text-zinc-100">{config.name}/</p>
      <ul className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2">
        {rows.map(([path, note], i) => (
          <li key={path} className="contents animate-in fade-in duration-300">
            <span className="select-none text-zinc-700">{i === rows.length - 1 ? "└─" : "├─"}</span>
            <span className="whitespace-nowrap text-zinc-300">{path}</span>
            <span className="truncate text-right text-zinc-500 sm:text-left">{note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
