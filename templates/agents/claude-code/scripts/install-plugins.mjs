// Installs the Claude Code plugins this project uses (listed in .claude/settings.json under
// enabledPlugins), for this project only. Run it once after cloning: pnpm agents:install
// Claude Code reads the list, but doesn't download plugins a project enables by itself.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const settings = JSON.parse(readFileSync(".claude/settings.json", "utf8"));
const claude = (args) => spawnSync("claude", ["plugin", ...args], { encoding: "utf8" });

if (spawnSync("claude", ["--version"], { encoding: "utf8" }).status !== 0) {
  console.error("Claude Code isn't installed (no `claude` command). See https://code.claude.com");
  process.exit(1);
}

let failed = 0;
for (const [name, { source }] of Object.entries(settings.extraKnownMarketplaces ?? {})) {
  const from = source.source === "github" ? source.repo : (source.path ?? source.url);
  const added = claude(["marketplace", "add", from, "--scope", "project"]);
  const output = `${added.stdout}${added.stderr}`;
  if (added.status !== 0 && !/already/i.test(output)) {
    console.error(`✖ marketplace ${name} (${from}): ${output.trim().split("\n").at(-1)}`);
    failed++;
  }
}

for (const [plugin, on] of Object.entries(settings.enabledPlugins ?? {})) {
  if (!on) continue;
  const result = claude(["install", plugin, "--scope", "project"]);
  const output = `${result.stdout}${result.stderr}`.trim();
  if (result.status === 0 || /already installed/i.test(output)) console.log(`✔ ${plugin}`);
  else {
    console.error(`✖ ${plugin}: ${output.split("\n").at(-1)}`);
    failed++;
  }
}

if (!failed)
  console.log("Plugins installed. In a running Claude Code session, run /reload-plugins.");
process.exit(failed ? 1 : 0);
