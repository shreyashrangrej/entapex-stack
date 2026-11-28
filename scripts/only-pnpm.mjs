// Blocks installs from any package manager other than pnpm.
// Runs as the root `preinstall` script, so it needs no dependencies.
// biome-ignore lint/suspicious/noUndeclaredEnvVars: set by the package manager, not by Turborepo tasks
const agent = process.env.npm_config_user_agent ?? "";

if (!agent.startsWith("pnpm/")) {
  const used = agent.split(" ")[0] || "an unknown package manager";
  console.error(
    `\n  entapex-stack uses pnpm only (you ran ${used}).\n` +
      "  Install pnpm: https://pnpm.io/installation\n" +
      "  Then run: pnpm install\n",
  );
  process.exit(1);
}
