import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  labelOf,
  PLUGINS,
  type Plugin,
  pluginAvailable,
  resolveConfig,
  type StackConfig,
} from "@entapex/stack-config";
import pc from "picocolors";
import {
  currentMarketplace,
  DEFAULT_MARKETPLACE,
  findPluginsDir,
  marketplaceSource,
  pluginDirsFor,
  vendorDirs,
  vendoredPluginFiles,
  withPluginSettings,
} from "./plugins";
import { run, tail } from "./run";
import { upgradeCommand } from "./upgrade-command";

const HELP = `Usage: create-entapex-stack plugins [list | add <names> | remove <names>] [--cwd <project>]

Plugins: ${PLUGINS.join(", ")} (entapex itself is always installed).
Run it in a project created with entapex-stack. It updates entapex.json, the Claude Code
settings and the skills other agents read, installs the Claude Code plugins, then runs
upgrade so the files that depend on plugins (workflows, deploys, AGENTS.md) follow.`;

/** `create-entapex-stack plugins …`: list, add or remove plugins in an existing project. */
export async function pluginsCommand(argv: string[]): Promise<number> {
  let values: { cwd?: string; marketplace?: string; help?: boolean };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        cwd: { type: "string" },
        marketplace: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    }));
  } catch (error) {
    console.error(
      `${pc.red("Error:")} ${error instanceof Error ? error.message : error}\n\n${HELP}`,
    );
    return 1;
  }
  if (values.help) {
    console.log(HELP);
    return 0;
  }

  const dir = resolve(values.cwd ?? process.cwd());
  const manifest = join(dir, "entapex.json");
  if (!existsSync(manifest)) {
    console.error(
      `${pc.red("Error:")} ${dir} has no entapex.json. Run this inside an entapex-stack project.`,
    );
    return 1;
  }
  const saved = JSON.parse(readFileSync(manifest, "utf8")) as { stack: StackConfig };
  const before = saved.stack;
  const [action = "list", ...rawNames] = positionals;

  if (action === "list") {
    for (const plugin of ["core", ...PLUGINS] as const) {
      const on = plugin === "core" || before.plugins.includes(plugin as Plugin);
      const usable = plugin === "core" || pluginAvailable(plugin as Plugin, before.platforms);
      if (usable)
        console.log(
          `${on ? pc.green("✔") : pc.dim("·")} ${plugin === "core" ? "entapex (always)" : labelOf("plugins", plugin)}`,
        );
    }
    return 0;
  }
  if (action !== "add" && action !== "remove") {
    console.error(`${pc.red("Error:")} Unknown action "${action}".\n\n${HELP}`);
    return 1;
  }

  const names = rawNames.flatMap((n) => n.split(",")).map((n) => n.trim().replace(/^entapex-/, ""));
  const unknown = names.filter((n) => !(PLUGINS as readonly string[]).includes(n));
  if (names.length === 0 || unknown.length) {
    console.error(
      `${pc.red("Error:")} ${unknown.length ? `Unknown plugin ${unknown.join(", ")}.` : "Name at least one plugin."} Use: ${PLUGINS.join(", ")}.`,
    );
    return 1;
  }
  const wanted =
    action === "add"
      ? [...new Set([...before.plugins, ...names])]
      : before.plugins.filter((p) => !names.includes(p));
  const { config: after, problems } = resolveConfig({
    ...before,
    plugins: wanted.length ? wanted : "none",
  });
  for (const problem of problems) console.log(pc.yellow(problem.message));
  if (action === "remove") {
    const kept = names.filter((n) => after.plugins.includes(n as Plugin));
    if (kept.length)
      console.log(
        pc.yellow(
          `Kept ${kept.join(", ")}: autopilot needs ${kept.length > 1 ? "them" : "it"}. Remove autopilot first.`,
        ),
      );
  }

  // entapex.json
  writeFileSync(manifest, `${JSON.stringify({ ...saved, stack: after }, null, 2)}\n`);

  // Skills for agents without plugins: clear the old copies, write the new ones.
  for (const skillsDir of new Set([...vendorDirs(before), ...vendorDirs(after)])) {
    const full = join(dir, skillsDir);
    if (!existsSync(full)) continue;
    for (const entry of readdirSync(full))
      if (/^entapex(-[a-z]+)?-/.test(entry)) rmSync(join(full, entry), { recursive: true });
  }
  rmSync(join(dir, ".agents/entapex"), { recursive: true, force: true });
  for (const [path, content] of vendoredPluginFiles(after, findPluginsDir())) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }

  // Claude Code: settings, then install and uninstall.
  const settingsFile = join(dir, ".claude/settings.json");
  if (after.agents.includes("claude-code") && existsSync(settingsFile)) {
    const source = values.marketplace
      ? marketplaceSource(values.marketplace)
      : (currentMarketplace(dir) ?? marketplaceSource(DEFAULT_MARKETPLACE));
    const settings = JSON.parse(readFileSync(settingsFile, "utf8"));
    writeFileSync(
      settingsFile,
      `${JSON.stringify(withPluginSettings(settings, after, source), null, 2)}\n`,
    );

    if (!process.env.CI && (await run("claude", ["--version"], dir)).ok) {
      const removed = pluginDirsFor(before).filter((p) => !pluginDirsFor(after).includes(p));
      if (before.plugins.includes("ponytail") && !after.plugins.includes("ponytail"))
        removed.push("ponytail@ponytail");
      for (const plugin of removed) {
        const id = plugin.includes("@") ? plugin : `${plugin}@entapex`;
        await run("claude", ["plugin", "uninstall", id, "--scope", "project"], dir);
      }
      const install = await run("pnpm", ["agents:install"], dir);
      if (!install.ok)
        console.log(
          pc.yellow(`Couldn't install the Claude Code plugins:\n${tail(install.output)}`),
        );
    } else {
      console.log(`Run ${pc.cyan("pnpm agents:install")} to install the Claude Code plugins.`);
    }
  }

  // Same style as the rest of the project, so `pnpm check` passes.
  const biome = join(dir, "node_modules/.bin/biome");
  if (existsSync(biome))
    await run(biome, ["check", "--write", "entapex.json", ".claude", ".agents"], dir);

  const list = after.plugins.length ? after.plugins.join(", ") : "none";
  console.log(`${pc.green("✔")} Plugins: entapex, ${list}`);

  // Workflows, deploys, Playwright and AGENTS.md depend on the plugins: let `upgrade` add, update
  // or remove them, without touching files you changed.
  return upgradeCommand(["--cwd", dir]);
}
