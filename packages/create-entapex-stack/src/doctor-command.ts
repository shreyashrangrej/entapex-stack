import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { normalizeConfig, type StackConfig } from "@entapex/stack-config";
import pc from "picocolors";
import pkg from "../package.json" with { type: "json" };
import { envFiles } from "./env";
import { LOCK_FILE } from "./lock";
import { pnpmVersion, run } from "./run";

const HELP = `Usage: pnpm create entapex-stack@latest doctor [--cwd <project>]

Checks that this computer and the project are ready for pnpm dev: Node, pnpm, git, installed
dependencies, the settings in each .env file, and the tools your stack needs (Docker for
Supabase and Docker hosting). Exits with 1 when something must be fixed first.`;

type Level = "ok" | "warn" | "fail";
export interface Finding {
  level: Level;
  message: string;
  /** What to do about it. */
  fix?: string;
}

/** `doctor`: what's ready, what's missing, and how to fix it. */
export async function doctorCommand(argv: string[]): Promise<number> {
  let values: { cwd?: string; help?: boolean };
  try {
    ({ values } = parseArgs({
      args: argv,
      allowPositionals: false,
      options: { cwd: { type: "string" }, help: { type: "boolean", short: "h" } },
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
  const findings = [...machineFindings(), ...(await toolFindings(dir)), ...projectFindings(dir)];
  for (const f of findings) {
    const icon =
      f.level === "ok" ? pc.green("✔") : f.level === "warn" ? pc.yellow("!") : pc.red("✖");
    console.log(`${icon} ${f.message}`);
    if (f.fix) console.log(`  ${pc.dim(f.fix)}`);
  }
  const fails = findings.filter((f) => f.level === "fail").length;
  const warns = findings.filter((f) => f.level === "warn").length;
  console.log(
    `\n${fails ? pc.red(`${fails} to fix`) : pc.green("Ready")}${warns ? `, ${pc.yellow(`${warns} to look at`)}` : ""}.`,
  );
  return fails ? 1 : 0;
}

function machineFindings(): Finding[] {
  const major = Number(process.versions.node.split(".")[0]);
  const node: Finding =
    major >= 22
      ? { level: "ok", message: `Node ${process.versions.node}` }
      : {
          level: "fail",
          message: `Node ${process.versions.node} is too old`,
          fix: "Install Node 22 or newer (https://nodejs.org).",
        };
  const pnpm = pnpmVersion();
  return [
    node,
    pnpm
      ? { level: "ok", message: `pnpm ${pnpm}` }
      : {
          level: "fail",
          message: "pnpm isn't installed",
          fix: "Install it: https://pnpm.io/installation",
        },
  ];
}

async function toolFindings(dir: string): Promise<Finding[]> {
  const git = await run("git", ["--version"], process.cwd());
  return [
    git.ok
      ? { level: "ok", message: git.output.trim() }
      : { level: "warn", message: "git isn't installed", fix: "Install it: https://git-scm.com" },
    ...(existsSync(dir) ? [] : [{ level: "fail" as const, message: `${dir} doesn't exist` }]),
  ];
}

/** Checks inside the project. Exported for tests. */
export function projectFindings(dir: string): Finding[] {
  const manifestFile = join(dir, "entapex.json");
  if (!existsSync(manifestFile))
    return [
      {
        level: "fail",
        message: `${dir} has no entapex.json`,
        fix: "Run this inside a project made with pnpm create entapex-stack.",
      },
    ];
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8")) as {
    stack: Record<string, unknown>;
    createdWith?: string;
    upgradedWith?: string;
  };
  const config = normalizeConfig(manifest.stack);
  const findings: Finding[] = [{ level: "ok", message: `Project ${config.name}` }];

  findings.push(
    existsSync(join(dir, "node_modules"))
      ? { level: "ok", message: "Dependencies installed" }
      : { level: "fail", message: "Dependencies aren't installed", fix: "Run pnpm install." },
  );
  if (!existsSync(join(dir, ".git")))
    findings.push({
      level: "warn",
      message: "Not a git repository",
      fix: "Run git init, so agents and upgrade can show their changes.",
    });

  findings.push(...settingsFindings(dir, config));
  findings.push(...stackToolFindings(config));

  const made = (manifest.upgradedWith ?? manifest.createdWith ?? "").split("@").at(-1);
  if (made && made !== pkg.version)
    findings.push({
      level: "warn",
      message: `Made with create-entapex-stack ${made}; ${pkg.version} is out`,
      fix: "See what changed: pnpm create entapex-stack@latest upgrade --dry-run",
    });
  if (!existsSync(join(dir, LOCK_FILE)))
    findings.push({
      level: "warn",
      message: `No ${LOCK_FILE}`,
      fix: "upgrade will treat every file that differs from the templates as yours, and keep it.",
    });
  return findings;
}

/** Every setting the stack needs, read from each app's .env. */
function settingsFindings(dir: string, config: StackConfig): Finding[] {
  const findings: Finding[] = [];
  for (const file of envFiles(config)) {
    const path = `${file.dir}/.env`;
    if (!existsSync(join(dir, path))) {
      findings.push({
        level: "fail",
        message: `${path} is missing`,
        fix: `Copy ${file.dir}/.env.example to ${path} and fill it in.`,
      });
      continue;
    }
    const values = readEnv(readFileSync(join(dir, path), "utf8"));
    const missing = file.vars.filter((v) => !v.optional && !values.get(v.name));
    if (!missing.length) {
      findings.push({ level: "ok", message: `${path}: every setting is filled in` });
      continue;
    }
    for (const v of missing)
      findings.push({
        level: "warn",
        message: `${path}: ${v.name} is empty (${v.about})`,
        fix: v.from ? `Get it from ${v.from}.` : undefined,
      });
  }
  return findings;
}

function stackToolFindings(config: StackConfig): Finding[] {
  const findings: Finding[] = [];
  const needs = [
    config.backend === "supabase" && "local Supabase",
    config.hosting === "docker" && "docker compose",
  ].filter(Boolean);
  if (needs.length) {
    const docker = spawnOk("docker", ["info"]);
    findings.push(
      docker
        ? { level: "ok", message: `Docker is running (${needs.join(", ")})` }
        : {
            level: "warn",
            message: `Docker isn't running, so ${needs.join(" and ")} can't start`,
            fix:
              config.backend === "supabase"
                ? "Start Docker, or use a hosted Supabase project (see the README)."
                : "Install and start Docker (https://docs.docker.com/get-docker/).",
          },
    );
  }
  if (config.agents.includes("claude-code") && !spawnOk("claude", ["--version"]))
    findings.push({
      level: "warn",
      message: "Claude Code isn't installed",
      fix: "Install it (https://claude.com/claude-code), then run pnpm agents:install.",
    });
  return findings;
}

/** Reads KEY=value lines; comments and blank lines are skipped. */
export function readEnv(text: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const name = line.slice(0, line.indexOf("=")).trim();
    const value = line
      .slice(line.indexOf("=") + 1)
      .trim()
      .replace(/^(["'])(.*)\1$/, "$2");
    values.set(name, value);
  }
  return values;
}

function spawnOk(command: string, args: string[]): boolean {
  return spawnSync(command, args, { stdio: "ignore" }).status === 0;
}
