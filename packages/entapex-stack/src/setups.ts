import { allSetups, normalizeConfig, type StackConfig, toArgs } from "@entapex/stack-config";

/**
 * The projects the end-to-end test and CI build: every platform, backend, host and auth
 * combination (from stack-config), the dashboard layout with and without sign-in, one project with
 * every coding agent, and one per hosting choice besides Vercel (their builds run in the e2e test too).
 * Built to dist/setups.mjs so plain scripts and GitHub Actions can read it.
 */
export interface Setup {
  name: string;
  config: StackConfig;
  /** CLI arguments that create it, after the program name. */
  args: string[];
}

export function setups(): Setup[] {
  const configs = [
    ...allSetups(),
    ...(
      [
        { backend: "drizzle", auth: "better-auth" },
        { backend: "supabase", auth: "workos" },
        { backend: "convex", auth: "clerk" },
        { backend: "none" },
      ] as const
    ).map((stack) =>
      normalizeConfig({
        name: `dashboard-${stack.backend}`,
        platforms: "web",
        layout: "dashboard",
        ...stack,
      }),
    ),
    normalizeConfig({
      name: "all-agents",
      agents: ["claude-code", "codex", "cursor", "gemini", "copilot", "opencode"],
    }),
    normalizeConfig({ name: "web-drizzle-docker", platforms: "web", hosting: "docker" }),
    normalizeConfig({
      name: "web-drizzle-cloudflare",
      platforms: "web",
      hosting: "cloudflare-workers",
    }),
    normalizeConfig({
      name: "web-convex-cloudflare",
      platforms: "web",
      backend: "convex",
      hosting: "cloudflare-workers",
    }),
  ];
  return configs.map((config) => ({ name: config.name, config, args: toArgs(config) }));
}
