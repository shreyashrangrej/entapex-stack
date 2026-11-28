import { allSetups, normalizeConfig, type StackConfig, toArgs } from "@entapex/stack-config";

/**
 * The projects the end-to-end test and CI build: every platform, backend, host and auth
 * combination (from stack-config), plus one project with every coding agent.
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
    normalizeConfig({
      name: "all-agents",
      agents: ["claude-code", "codex", "cursor", "gemini", "copilot", "opencode"],
    }),
  ];
  return configs.map((config) => ({ name: config.name, config, args: toArgs(config) }));
}
