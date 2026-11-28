import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin, StackConfig } from "@entapex/stack-config";
import { skillsDirs } from "./skills";

/**
 * entapex plugins in a project.
 *
 * - Claude Code installs them as real plugins from the entapex marketplace (this repo's
 *   .claude-plugin/marketplace.json): `.claude/settings.json` declares the marketplace and the
 *   enabled plugins, and `pnpm agents:install` installs them for the project.
 * - Other agents get the same skills copied into the folders they read (.agents/skills and
 *   .github/skills), named entapex-<skill>, entapex-web-<skill> and so on.
 */

/** Repo-level name of each plugin the CLI can install. "core" is always installed. */
const PLUGIN_DIRS: Partial<Record<Plugin | "core", string>> = {
  core: "entapex",
  web: "entapex-web",
  android: "entapex-android",
  git: "entapex-git",
  test: "entapex-test",
  release: "entapex-release",
  autopilot: "entapex-autopilot",
};

/** Plugins you can pick that aren't built yet (none right now). */
const COMING_LATER: readonly Plugin[] = [];

/** Where projects install entapex plugins from, unless --marketplace says otherwise. */
export const DEFAULT_MARKETPLACE = "ShreyashRangrej/entapex-stack";
const PONYTAIL = { marketplace: "ponytail", repo: "DietrichGebert/ponytail", plugin: "ponytail" };

/** The plugin folders (relative to the plugins dir) this project gets. */
export function pluginDirsFor(config: StackConfig): string[] {
  return (["core", ...config.plugins] as const)
    .map((id) => PLUGIN_DIRS[id])
    .filter((dir): dir is string => Boolean(dir));
}

/** Picked plugins that aren't built yet. Saved in entapex.json and added when they ship. */
export function pendingPlugins(config: StackConfig): Plugin[] {
  return config.plugins.filter((p) => COMING_LATER.includes(p));
}

type Source = { source: "github"; repo: string } | { source: "directory"; path: string };

/** A GitHub "owner/repo", or a folder that contains .claude-plugin/marketplace.json. */
export function marketplaceSource(spec: string, cwd = process.cwd()): Source {
  const looksLikePath = spec.startsWith(".") || spec.startsWith("/") || isAbsolute(spec);
  if (looksLikePath || existsSync(join(resolve(cwd, spec), ".claude-plugin/marketplace.json"))) {
    return { source: "directory", path: resolve(cwd, spec) };
  }
  return { source: "github", repo: spec };
}

type Json = Record<string, unknown>;

/**
 * Updates Claude Code's project settings for the picked plugins: the marketplaces, the enabled
 * plugins (only entapex and ponytail entries are touched) and the status line.
 */
export function withPluginSettings(settings: Json, config: StackConfig, marketplace: Source): Json {
  const markets = { ...((settings.extraKnownMarketplaces as Json | undefined) ?? {}) };
  markets.entapex = { source: marketplace };
  const ponytail = config.plugins.includes("ponytail");
  if (ponytail)
    markets[PONYTAIL.marketplace] = { source: { source: "github", repo: PONYTAIL.repo } };
  else delete markets[PONYTAIL.marketplace];

  const enabled = Object.fromEntries(
    Object.entries((settings.enabledPlugins as Record<string, boolean> | undefined) ?? {}).filter(
      ([key]) => !key.endsWith("@entapex") && !key.endsWith(`@${PONYTAIL.marketplace}`),
    ),
  );
  for (const dir of pluginDirsFor(config)) enabled[`${dir}@entapex`] = true;
  if (ponytail) enabled[`${PONYTAIL.plugin}@${PONYTAIL.marketplace}`] = true;

  return {
    ...settings,
    extraKnownMarketplaces: markets,
    enabledPlugins: enabled,
    statusLine: {
      type: "command",
      command: 'node "$CLAUDE_PROJECT_DIR/scripts/statusline.mjs"',
      padding: 1,
    },
  };
}

/** The marketplace a project already uses, from its .claude/settings.json. */
export function currentMarketplace(projectDir: string): Source | null {
  const file = join(projectDir, ".claude/settings.json");
  if (!existsSync(file)) return null;
  const settings = JSON.parse(readFileSync(file, "utf8")) as Json;
  const entry = (settings.extraKnownMarketplaces as Json | undefined)?.entapex as
    | { source?: Source }
    | undefined;
  return entry?.source ?? null;
}

/** The repo's plugins/ folder: next to the package when installed from npm, or in the repo. */
export function findPluginsDir(): string {
  const candidates = [
    fileURLToPath(new URL("../plugins", import.meta.url)),
    fileURLToPath(new URL("../../../plugins", import.meta.url)),
  ];
  const found = candidates.find((dir) => existsSync(join(dir, "entapex")));
  if (!found) throw new Error(`Plugins not found. Looked in:\n${candidates.join("\n")}`);
  return found;
}

/** Skill folders that agents other than Claude Code read (Claude Code installs real plugins). */
export function vendorDirs(config: StackConfig): string[] {
  return skillsDirs(config).filter((dir) => dir !== ".claude/skills");
}

/** Where copied subagent instructions go, for agents without plugins. */
const VENDORED_AGENTS = ".agents/entapex/agents";

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path).map((f) => join(name, f)) : [name];
  });
}

/**
 * The plugins' skills and subagents as plain files, for agents without Claude Code plugins.
 * `/entapex:spec` becomes the skill `entapex-spec`, and paths to the plugin's own files point at
 * the copies.
 */
export function vendoredPluginFiles(config: StackConfig, pluginsDir: string): Map<string, string> {
  const files = new Map<string, string>();
  const dirs = vendorDirs(config);
  if (dirs.length === 0) return files;

  for (const plugin of pluginDirsFor(config)) {
    const root = join(pluginsDir, plugin);
    const skillsRoot = join(root, "skills");
    for (const skill of existsSync(skillsRoot) ? readdirSync(skillsRoot) : []) {
      const name = `${plugin}-${skill}`;
      for (const dir of dirs) {
        for (const file of filesIn(join(skillsRoot, skill))) {
          let text = readFileSync(join(skillsRoot, skill, file), "utf8");
          if (file === "SKILL.md") text = text.replace(/^name: .*$/m, `name: ${name}`);
          text = text
            .replaceAll("${CLAUDE_SKILL_DIR}", `${dir}/${name}`)
            .replace(/\/(entapex(?:-[a-z]+)?):([\w-]+)/g, "$1-$2")
            .replaceAll("this plugin's `agents/` folder", `\`${VENDORED_AGENTS}/\``)
            .replace(/`agents\/([\w-]+\.md)`/g, `\`${VENDORED_AGENTS}/$1\``);
          files.set(`${dir}/${name}/${file}`, text);
        }
      }
    }
    const agentsRoot = join(root, "agents");
    for (const file of existsSync(agentsRoot) ? readdirSync(agentsRoot) : []) {
      files.set(`${VENDORED_AGENTS}/${file}`, readFileSync(join(agentsRoot, file), "utf8"));
    }
  }
  return files;
}

/** True for files this module writes, so `plugins remove` can clear them first. */
export function isVendoredPath(path: string, config: StackConfig): boolean {
  if (path.startsWith(`${VENDORED_AGENTS}/`)) return true;
  return vendorDirs(config).some((dir) => {
    const rest = relative(dir, path);
    return !rest.startsWith("..") && /^entapex(-[a-z]+)?-[\w-]+[\\/]/.test(rest);
  });
}
