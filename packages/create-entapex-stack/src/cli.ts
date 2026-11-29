import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import * as p from "@clack/prompts";
import { resolveConfig, type StackConfig, stackSummary } from "@entapex/stack-config";
import pc from "picocolors";
import pkg from "../package.json" with { type: "json" };
import { ArgsError, parseCliArgs, usage } from "./args";
import { connectCommand } from "./connect-command";
import { doctorCommand } from "./doctor-command";
import { fingerprints, writeLock } from "./lock";
import { pendingPlugins } from "./plugins";
import { pluginsCommand } from "./plugins-command";
import { askMissing } from "./prompts";
import { pnpmVersion, run, tail } from "./run";
import { scaffold } from "./scaffold";
import { upgradeCommand } from "./upgrade-command";

const FALLBACK_PNPM = "12.21.0";

const LAUNCH: Record<StackConfig["agents"][number], string> = {
  "claude-code": "claude",
  codex: "codex",
  cursor: "cursor .",
  gemini: "gemini",
  copilot: "copilot",
  opencode: "opencode",
};

function isEmptyOrMissing(dir: string): boolean {
  return !existsSync(dir) || readdirSync(dir).length === 0;
}

/** Runs the CLI. Returns the process exit code. */
export async function main(argv: string[]): Promise<number> {
  // `plugins …` changes an existing project's plugins instead of creating one.
  const command = argv.find(
    (arg, i) => !arg.startsWith("-") && !/^--(cwd|marketplace)$/.test(argv[i - 1] ?? ""),
  );
  if (command === "plugins") return pluginsCommand(argv.filter((arg) => arg !== "plugins"));
  if (command === "connect") return connectCommand(argv.filter((arg) => arg !== "connect"));
  if (command === "upgrade") return upgradeCommand(argv.filter((arg) => arg !== "upgrade"));
  if (command === "doctor") return doctorCommand(argv.filter((arg) => arg !== "doctor"));

  let args: ReturnType<typeof parseCliArgs>;
  try {
    args = parseCliArgs(argv);
  } catch (error) {
    if (!(error instanceof ArgsError)) throw error;
    console.error(`${pc.red("Error:")} ${error.message}\n\nRun with --help to see every option.`);
    return 1;
  }
  if (args.help) {
    console.log(usage());
    return 0;
  }
  if (args.version) {
    console.log(pkg.version);
    return 0;
  }

  // pnpm only: refuse npm, yarn and bun.
  const agent = process.env.npm_config_user_agent;
  if (agent && !agent.startsWith("pnpm/")) {
    console.error(
      `${pc.red("entapex-stack uses pnpm only")} (you ran ${agent.split(" ")[0]}).\n` +
        "Install pnpm (https://pnpm.io/installation), then run:\n\n" +
        "  pnpm create entapex-stack@latest\n",
    );
    return 1;
  }

  const fromFlags = resolveConfig(args.input);
  const flagErrors = fromFlags.problems.filter((problem) => problem.level === "error");
  if (flagErrors.length) {
    for (const problem of flagErrors) console.error(`${pc.red("Error:")} ${problem.message}`);
    console.error("\nRun with --help to see every option.");
    return 1;
  }

  p.intro(`${pc.bgYellow(pc.black(" entapex-stack "))} ${pc.dim(`v${pkg.version}`)}`);
  for (const problem of fromFlags.problems) p.log.warn(problem.message);

  const interactive = !args.yes && process.stdin.isTTY === true && process.stdout.isTTY === true;
  let input = args.input;
  if (interactive) {
    const answers = await askMissing(args.input);
    if (!answers) {
      p.cancel("Cancelled. Nothing was created.");
      return 1;
    }
    input = answers;
  } else if (!args.yes) {
    p.log.info("No terminal to ask questions in, so unanswered questions use their defaults.");
  }

  const { config } = resolveConfig(input);
  const target = resolve(args.cwd ?? process.cwd(), config.name);
  if (!isEmptyOrMissing(target)) {
    p.cancel(`${target} already exists and isn't empty. Pick another name or remove the folder.`);
    return 1;
  }

  const installedPnpm = pnpmVersion();
  if (args.install && !installedPnpm) {
    p.cancel("pnpm was not found. Install it (https://pnpm.io/installation) and run this again.");
    return 1;
  }

  p.note(
    stackSummary(config)
      .map(([label, value]) => `${pc.dim(label.padEnd(15))}${value}`)
      .join("\n"),
    config.name,
  );

  const spin = p.spinner();
  spin.start("Creating files");
  const files = await scaffold(config, target, {
    pnpmVersion: installedPnpm ?? FALLBACK_PNPM,
    cliVersion: pkg.version,
    marketplace: args.marketplace,
  });
  spin.stop(`Created ${files.length} files in ${pc.cyan(target)}`);

  if (args.install) {
    spin.start("Installing dependencies with pnpm (this can take a minute)");
    const install = await run("pnpm", ["install"], target);
    if (!install.ok) {
      spin.error("pnpm install failed");
      p.log.message(tail(install.output));
      p.outro(
        `The project was created. Fix the error above, then run ${pc.cyan("pnpm install")} in it.`,
      );
      return 1;
    }
    spin.stop("Installed dependencies");

    // Claude Code doesn't download plugins a project enables, so install them for this project.
    // Skipped in CI, where nobody uses them and installing would change the machine's Claude setup.
    if (config.agents.includes("claude-code") && !process.env.CI) {
      if (await hasClaude()) {
        spin.start("Installing the Claude Code plugins for this project");
        const plugins = await run("pnpm", ["agents:install"], target);
        if (plugins.ok) spin.stop("Installed the Claude Code plugins");
        else {
          spin.error("Couldn't install the Claude Code plugins");
          p.log.message(tail(plugins.output));
          p.log.info(`Try again later with ${pc.cyan("pnpm agents:install")} in the project.`);
        }
      } else {
        p.log.info(
          `Claude Code isn't installed here. After installing it, run ${pc.cyan("pnpm agents:install")}.`,
        );
      }
    }

    // Generated files follow the project's own Biome style, so `pnpm check` passes from the start.
    const format = await run("pnpm", ["exec", "biome", "check", "--write", "."], target);
    if (!format.ok) p.log.warn("Biome reported issues. Run pnpm check to see them.");
  }

  // Fingerprint what was written (after formatting), so `upgrade` can tell your edits from ours.
  writeLock(target, { version: pkg.version, files: fingerprints(target, files) });

  if (args.git) {
    const init = await run("git", ["init", "-b", "main"], target);
    const add = init.ok && (await run("git", ["add", "-A"], target));
    const commit =
      add &&
      add.ok &&
      (await run("git", ["commit", "-m", "Initial commit from entapex-stack"], target));
    if (commit && commit.ok) p.log.success("Created a git repository with the first commit");
    else if (init.ok)
      p.log.warn("Created a git repository, but couldn't commit. Make the first commit yourself.");
    else p.log.warn("Couldn't run git init. Skipped git.");
  }

  const later = pendingPlugins(config);
  if (later.length)
    p.log.info(
      `${later.map((x) => `entapex-${x}`).join(", ")} arrive in the autopilot release; your pick is saved in entapex.json.`,
    );

  const steps = [`cd ${config.name}`];
  if (!args.install) steps.push("pnpm install");
  steps.push("pnpm dev");
  p.note(
    `${steps.join("\n")}\n\n${pc.dim("Then open your coding agent in the folder:")}\n${LAUNCH[config.agents[0] ?? "claude-code"]}`,
    "Next steps",
  );
  p.outro("Happy building!");
  return 0;
}

async function hasClaude(): Promise<boolean> {
  return (await run("claude", ["--version"], process.cwd())).ok;
}
