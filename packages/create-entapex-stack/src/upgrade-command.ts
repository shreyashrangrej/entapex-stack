import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { normalizeConfig, type StackConfig } from "@entapex/stack-config";
import pc from "picocolors";
import pkg from "../package.json" with { type: "json" };
import { fingerprint, fingerprints, LOCK_FILE, readLock, tracked, writeLock } from "./lock";
import { currentMarketplace, withPluginSettings } from "./plugins";
import { run } from "./run";
import { scaffold } from "./scaffold";

const HELP = `Usage: pnpm create entapex-stack@latest upgrade [--dry-run] [--cwd <project>]

Brings a project up to date with this version's templates. Run it inside the project, on a clean
git tree so you can review the change.

  Files you haven't changed are updated, new template files are added, and files the templates
  dropped are removed. Files you changed are left as they are; the new version is saved in
  .entapex/upgrade/ so you (or your agent) can merge it in.

  --dry-run   Show what would change, and change nothing`;

export interface UpgradePlan {
  added: string[];
  updated: string[];
  removed: string[];
  /** Changed by you and by the templates: left alone, new version saved for merging. */
  kept: string[];
  /** Removed by you: not added back. */
  skipped: string[];
}

/** `upgrade`: regenerate the project from the current templates and apply the safe changes. */
export async function upgradeCommand(argv: string[]): Promise<number> {
  let values: { cwd?: string; "dry-run"?: boolean; help?: boolean };
  try {
    ({ values } = parseArgs({
      args: argv,
      allowPositionals: false,
      options: {
        cwd: { type: "string" },
        "dry-run": { type: "boolean" },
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
  const manifestFile = join(dir, "entapex.json");
  if (!existsSync(manifestFile)) {
    console.error(
      `${pc.red("Error:")} ${dir} has no entapex.json. Run this inside an entapex-stack project.`,
    );
    return 1;
  }
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8")) as {
    stack: Partial<StackConfig>;
    [key: string]: unknown;
  };
  const config = normalizeConfig(manifest.stack as Record<string, unknown>);
  const dryRun = values["dry-run"] === true;

  const fresh = mkdtempSync(join(tmpdir(), "entapex-upgrade-"));
  try {
    const target = join(fresh, config.name);
    const written = await scaffold(config, target, {
      pnpmVersion: projectPnpm(dir) ?? "12.21.0",
      cliVersion: pkg.version,
    });
    keepMarketplace(dir, target, config);
    // Format the fresh copy the way `create` formats a new project, so unchanged files match.
    const biome = join(dir, "node_modules/.bin/biome");
    if (existsSync(biome)) await run(biome, ["check", "--write", "."], target);

    const plan = planUpgrade(dir, target, written);
    print(plan, dryRun);
    if (dryRun) return 0;

    applyUpgrade(dir, target, plan);
    writeLock(dir, {
      version: pkg.version,
      files: { ...lockedSkips(dir, plan), ...fingerprints(target, written) },
    });
    manifest.upgradedWith = `create-entapex-stack@${pkg.version}`;
    manifest.stack = config;
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    // Same style as the rest of the project, so `pnpm check` passes.
    if (existsSync(biome)) await run(biome, ["format", "--write", "entapex.json", LOCK_FILE], dir);

    console.log(
      `\n${pc.green("Upgraded")} to create-entapex-stack@${pkg.version}. Next: ${pc.cyan("pnpm install")}, then ${pc.cyan("pnpm check")}, and review ${pc.cyan("git diff")}.`,
    );
    return 0;
  } finally {
    rmSync(fresh, { recursive: true, force: true });
  }
}

/** Decides what happens to each file. `fresh` is the project regenerated from the templates. */
export function planUpgrade(dir: string, fresh: string, written: string[]): UpgradePlan {
  const lock = readLock(dir);
  const before = lock?.files ?? {};
  const plan: UpgradePlan = { added: [], updated: [], removed: [], kept: [], skipped: [] };
  const now = new Set(written.filter(tracked));

  for (const path of [...now].sort()) {
    const next = fingerprint(readFileSync(join(fresh, path)));
    const file = join(dir, path);
    if (!existsSync(file)) {
      // In the lock but gone from the project: you deleted it, so don't bring it back.
      if (path in before) plan.skipped.push(path);
      else plan.added.push(path);
      continue;
    }
    const current = fingerprint(readFileSync(file));
    if (current === next) continue;
    // Only you changed it: the templates have nothing new for this file.
    if (before[path] === next) continue;
    if (before[path] === current) plan.updated.push(path);
    else plan.kept.push(path);
  }

  for (const path of Object.keys(before).sort()) {
    if (now.has(path)) continue;
    const file = join(dir, path);
    if (!existsSync(file)) continue;
    if (fingerprint(readFileSync(file)) === before[path]) plan.removed.push(path);
    else plan.kept.push(path);
  }
  return plan;
}

export function applyUpgrade(dir: string, fresh: string, plan: UpgradePlan): void {
  for (const path of [...plan.added, ...plan.updated]) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), readFileSync(join(fresh, path)));
  }
  for (const path of plan.removed) rmSync(join(dir, path), { force: true });
  const saved = join(dir, ".entapex/upgrade");
  rmSync(saved, { recursive: true, force: true });
  for (const path of plan.kept) {
    if (!existsSync(join(fresh, path))) continue;
    mkdirSync(dirname(join(saved, path)), { recursive: true });
    writeFileSync(join(saved, path), readFileSync(join(fresh, path)));
  }
}

/** Files you deleted stay recorded, so the next upgrade doesn't add them back either. */
function lockedSkips(dir: string, plan: UpgradePlan): Record<string, string> {
  const before = readLock(dir)?.files ?? {};
  return Object.fromEntries(plan.skipped.map((path) => [path, before[path] ?? ""]));
}

function print(plan: UpgradePlan, dryRun: boolean) {
  const groups: [string, string[], (s: string) => string][] = [
    ["Add", plan.added, pc.green],
    ["Update", plan.updated, pc.cyan],
    ["Remove", plan.removed, pc.red],
    ["Keep yours (changed by you and by the templates)", plan.kept, pc.yellow],
    ["Not added back (you deleted them)", plan.skipped, pc.dim],
  ];
  const total = plan.added.length + plan.updated.length + plan.removed.length;
  if (total === 0 && plan.kept.length === 0) {
    console.log(`${pc.green("Up to date")} with create-entapex-stack@${pkg.version}.`);
    return;
  }
  for (const [title, files, color] of groups) {
    if (!files.length) continue;
    console.log(`\n${color(title)} (${files.length})`);
    for (const file of files) console.log(`  ${file}`);
  }
  if (plan.kept.length)
    console.log(
      `\nThe template versions of the kept files ${dryRun ? "would be" : "are"} in ${pc.cyan(".entapex/upgrade/")}: compare them with yours and merge what you want.`,
    );
  if (dryRun) console.log(`\n${pc.dim("Dry run: nothing was changed.")}`);
}

function projectPnpm(dir: string): string | null {
  try {
    const { packageManager } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
      packageManager?: string;
    };
    return packageManager?.startsWith("pnpm@")
      ? (packageManager.slice(5).split("+")[0] ?? null)
      : null;
  } catch {
    return null;
  }
}

/** Keep the plugin marketplace the project already uses (a fork, or a local folder). */
function keepMarketplace(dir: string, fresh: string, config: StackConfig) {
  const source = currentMarketplace(dir);
  const file = join(fresh, ".claude/settings.json");
  if (!source || !existsSync(file)) return;
  const settings = JSON.parse(readFileSync(file, "utf8"));
  writeFileSync(file, `${JSON.stringify(withPluginSettings(settings, config, source), null, 2)}\n`);
}
