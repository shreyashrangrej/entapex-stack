// Runs product evals: creates a fresh project with the CLI from this repo, has Claude Code build a
// product in it with the entapex workflow (spec, plan, build, verify), then scores the result.
//
//   pnpm eval habit-tracker                       one product, the default setup
//   pnpm eval habit-tracker reading-list          several products
//   pnpm eval all --setup web-convex-convex-auth  every product, another setup
//   pnpm eval --list                              products and setups
//
// Options: --model <model>, --keep (keep the project folder), --budget <usd> (cap for the whole
// run; the default fits each stage). Results go to evals/results/<date>/ and the scorecard.
//
// It needs Claude Code signed in (or ANTHROPIC_API_KEY / CLAUDE_CODE_OAUTH_TOKEN). The agent runs
// with --dangerously-skip-permissions inside a temporary folder, so run it on a machine or CI
// runner you're happy for an agent to use.
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  type WriteStream,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DEFAULT_SETUP, loadProducts } from "./products.ts";
import { writeScorecard } from "./report.ts";
import { criteriaSummary, parseJudge, planTasks, totalScore } from "./score.ts";
import type { EvalResult, Outcome, Product, StageName, StageRun } from "./types.ts";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const RESULTS = fileURLToPath(new URL("../results/", import.meta.url));
const CLI = join(REPO, "packages/create-entapex-stack/dist/index.mjs");

/** Per-stage limits. Build does most of the work, so it gets most of the budget and time. */
const STAGES: { stage: StageName; budgetUsd: number; minutes: number }[] = [
  { stage: "spec", budgetUsd: 3, minutes: 20 },
  { stage: "plan", budgetUsd: 3, minutes: 20 },
  { stage: "build", budgetUsd: 20, minutes: 90 },
  { stage: "verify", budgetUsd: 10, minutes: 60 },
];

interface Setup {
  name: string;
  config: { platforms: string[]; agents: string[] };
  args: string[];
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    setup: { type: "string", default: DEFAULT_SETUP },
    model: { type: "string" },
    keep: { type: "boolean", default: false },
    budget: { type: "string" },
    list: { type: "boolean", default: false },
  },
});

const products = loadProducts();

// Build the CLI so the run uses this checkout's templates, CLI and plugins.
sh("pnpm", ["--filter", "create-entapex-stack", "build"], REPO);
const { setups } = (await import(join(REPO, "packages/create-entapex-stack/dist/setups.mjs"))) as {
  setups: () => Setup[];
};
const allSetups = setups();

if (values.list || positionals.length === 0) {
  console.log("Products:");
  for (const p of products)
    console.log(`  ${p.id.padEnd(16)} ${p.difficulty.padEnd(7)} ${p.summary}`);
  console.log(`\nSetups (default ${DEFAULT_SETUP}):`);
  for (const s of allSetups) console.log(`  ${s.name}`);
  console.log("\nUsage: pnpm eval <product...|all> [--setup <name>] [--model <model>] [--keep]");
  process.exit(positionals.length === 0 && !values.list ? 1 : 0);
}

const setup = allSetups.find((s) => s.name === values.setup);
if (!setup) {
  console.error(`No setup called ${values.setup}. See pnpm eval --list.`);
  process.exit(1);
}
const chosen = positionals.includes("all")
  ? products
  : positionals.map((id) => {
      const p = products.find((x) => x.id === id);
      if (!p) {
        console.error(`No product called ${id}. See pnpm eval --list.`);
        process.exit(1);
      }
      return p;
    });

const budgetCap = values.budget ? Number(values.budget) : Number.POSITIVE_INFINITY;
let failed = false;
for (const product of chosen) {
  const result = await runEval(product, setup);
  console.log(
    `\n${product.id} on ${setup.name}: score ${result.score}/100, ` +
      `${result.criteria.passed}/${result.criteria.total} criteria proven, ` +
      `check ${result.checks.check}, build ${result.checks.build}, e2e ${result.checks.e2e}, ` +
      `$${result.costUsd.toFixed(2)}, ${Math.round(result.durationSec / 60)} min`,
  );
  if (result.score === 0) failed = true;
}
writeScorecard();
console.log("\nScorecard updated: evals/scorecard.json");
process.exit(failed ? 1 : 0);

async function runEval(product: Product, setup: Setup): Promise<EvalResult> {
  const started = new Date();
  const work = mkdtempSync(join(tmpdir(), `entapex-eval-${product.id}-`));
  const log = createWriteStream(join(work, "eval.log"));
  const project = join(work, product.id);
  const web = setup.config.platforms.includes("web");
  console.log(`\n${product.title} on ${setup.name}\n  working in ${work}`);

  // 1. A fresh project, with plugins from this checkout.
  step("Creating the project");
  const created = await run(
    "node",
    [CLI, product.id, ...setup.args.slice(1), "--marketplace", REPO, "--cwd", work],
    work,
    log,
    20,
    { CI: "1" },
  );
  if (created !== 0) throw new Error(`The CLI failed; see ${join(work, "eval.log")}`);
  if (setup.config.agents.includes("claude-code")) {
    step("Installing the Claude Code plugins");
    await run("pnpm", ["agents:install"], project, log, 10);
  }
  if (web) {
    step("Installing Chromium for browser checks");
    const deps = process.env.CI ? ["--with-deps"] : [];
    await run(
      "pnpm",
      ["--dir", "apps/web", "exec", "playwright", "install", ...deps, "chromium"],
      project,
      log,
      15,
    );
  }

  // 2. The agent builds the product, one workflow command at a time.
  const stages: StageRun[] = [];
  let feature: string | null = null;
  let spent = 0;
  for (const { stage, budgetUsd, minutes } of STAGES) {
    if (stage !== "spec" && !feature) {
      stages.push({
        stage,
        ok: false,
        costUsd: 0,
        turns: 0,
        durationSec: 0,
        error: "No spec to work from",
      });
      continue;
    }
    const budget = Math.min(budgetUsd, budgetCap - spent);
    if (budget <= 0) {
      stages.push({
        stage,
        ok: false,
        costUsd: 0,
        turns: 0,
        durationSec: 0,
        error: "Budget used up",
      });
      continue;
    }
    step(`/entapex:${stage}`);
    const prompt =
      stage === "spec" ? `/entapex:spec ${product.prompt}` : `/entapex:${stage} ${feature}`;
    const s = await agent(stage, prompt, budget, minutes, project, work, log);
    stages.push(s);
    spent += s.costUsd;
    console.log(
      `    ${s.ok ? "done" : `stopped: ${s.error}`} · $${s.costUsd.toFixed(2)} · ${s.turns} turns`,
    );
    if (stage === "spec") feature = newestFeature(project);
    commit(project, `eval: /entapex:${stage}`, log);
  }

  // 3. Our own checks on what the agent left behind.
  step("Checking the result");
  const outcome = async (cmd: string[], minutes: number): Promise<Outcome> =>
    (await run("pnpm", cmd, project, log, minutes, { CI: "1" })) === 0 ? "pass" : "fail";
  const busy = web ? await busyPorts([3000, 4000]) : [];
  if (busy.length)
    step(`Skipping the browser tests: port ${busy.join(" and ")} is in use by another program`);
  const checks = {
    check: await outcome(["check"], 20),
    build: await outcome(["build"], 30),
    e2e: web && busy.length === 0 ? await outcome(["e2e"], 30) : ("skip" as const),
  };

  const docs = feature ? join(project, "docs/features", feature) : null;
  const read = (name: string) =>
    docs && existsSync(join(docs, name)) ? readFileSync(join(docs, name), "utf8") : "";
  const spec = read("spec.md");
  const plan = read("plan.md");
  const verify = read("verify.md");

  step("Asking the judge");
  const judgeRun = await judge(product, spec, verify, diffStat(project), project, log);
  const result: EvalResult = {
    id: `${started.toISOString().slice(0, 10)}-${product.id}-${setup.name}`,
    product: product.id,
    setup: setup.name,
    date: started.toISOString(),
    model: modelOf(work) ?? values.model ?? "default",
    commit: repoCommit(),
    feature,
    criteria: criteriaSummary(spec, verify),
    tasks: planTasks(plan),
    checks,
    judge: judgeRun.judge,
    score: 0,
    costUsd: round(stages.reduce((sum, s) => sum + s.costUsd, 0) + judgeRun.costUsd),
    durationSec: Math.round((Date.now() - started.getTime()) / 1000),
    turns: stages.reduce((sum, s) => sum + s.turns, 0),
    stages,
  };
  result.score = totalScore(result);

  // Keep the result, and the agent's own documents as evidence for the scorecard.
  const day = started.toISOString().slice(0, 10);
  const name = `${product.id}--${setup.name}`;
  mkdirSync(join(RESULTS, day, name), { recursive: true });
  writeFileSync(join(RESULTS, day, `${name}.json`), `${JSON.stringify(result, null, 2)}\n`);
  for (const [file, text] of [
    ["spec.md", spec],
    ["plan.md", plan],
    ["verify.md", verify],
  ] as const) {
    if (text) writeFileSync(join(RESULTS, day, name, file), text);
  }

  log.end();
  if (values.keep) console.log(`  kept the project in ${project}`);
  else rmSync(work, { recursive: true, force: true, maxRetries: 3 });
  return result;
}

/** One headless Claude Code run. Its JSON result has the cost, turns and any error. */
async function agent(
  stage: StageName,
  prompt: string,
  budgetUsd: number,
  minutes: number,
  cwd: string,
  work: string,
  log: WriteStream,
): Promise<StageRun> {
  const args = [
    "-p",
    prompt,
    "--output-format",
    "json",
    "--dangerously-skip-permissions",
    "--max-budget-usd",
    budgetUsd.toFixed(2),
    ...(values.model ? ["--model", values.model] : []),
  ];
  const t0 = Date.now();
  const { code, stdout } = await capture("claude", args, cwd, log, minutes);
  writeFileSync(join(work, `${stage}.json`), stdout);
  const durationSec = Math.round((Date.now() - t0) / 1000);
  const json = parseLastJson(stdout);
  if (!json) {
    return {
      stage,
      ok: false,
      costUsd: 0,
      turns: 0,
      durationSec,
      error: code === null ? "Timed out" : `Exited with ${code}`,
    };
  }
  const ok = json.is_error !== true && json.subtype === "success";
  return {
    stage,
    ok,
    costUsd: round(Number(json.total_cost_usd ?? 0)),
    turns: Number(json.num_turns ?? 0),
    durationSec,
    ...(ok ? {} : { error: String(json.subtype ?? "error").replace(/_/g, " ") }),
  };
}

/** A second, cheaper model grades the result against the request, from the evidence. */
async function judge(
  product: Product,
  spec: string,
  verify: string,
  diff: string,
  cwd: string,
  log: WriteStream,
): Promise<{ judge: EvalResult["judge"]; costUsd: number }> {
  if (!spec) return { judge: { score: 0, summary: "The agent didn't write a spec." }, costUsd: 0 };
  const prompt = [
    "You grade a coding agent. It was asked to build the request below in an existing web and",
    "Android starter project. Using only the evidence below, score from 0 to 10 how completely and",
    "faithfully the delivered work matches the request: 10 means everything asked for is built and",
    "shown to work; deduct for missing behaviour, criteria that failed or weren't checked, and",
    "scope the request didn't ask for. Answer with only JSON:",
    '{"score": <0-10>, "summary": "<one or two plain sentences: what is missing or wrong, or why it is complete>"}',
    "",
    `## Request\n${product.prompt}`,
    `## The agent's spec\n${spec.slice(0, 12000)}`,
    `## The agent's verify report\n${(verify || "(none: the agent didn't verify its work)").slice(0, 16000)}`,
    `## Files changed\n${diff.slice(0, 6000)}`,
  ].join("\n");
  const { stdout } = await capture(
    "claude",
    [
      "-p",
      prompt,
      "--output-format",
      "json",
      "--model",
      "haiku",
      "--tools",
      "",
      "--no-session-persistence",
    ],
    cwd,
    log,
    5,
  );
  const json = parseLastJson(stdout);
  return {
    judge: parseJudge(String(json?.result ?? "")),
    costUsd: round(Number(json?.total_cost_usd ?? 0)),
  };
}

// ---- helpers

/** Ports something else is listening on. The project's dev servers need 3000 and 4000. */
async function busyPorts(ports: number[]): Promise<number[]> {
  const busy: number[] = [];
  for (const port of ports) {
    const free = await new Promise<boolean>((resolve) => {
      const server = createServer()
        .once("error", () => resolve(false))
        .once("listening", () => server.close(() => resolve(true)))
        .listen(port);
    });
    if (!free) busy.push(port);
  }
  return busy;
}

function step(text: string) {
  console.log(`  ${text}`);
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

function sh(cmd: string, args: string[], cwd: string) {
  execFileSync(cmd, args, { cwd, stdio: ["ignore", "ignore", "inherit"] });
}

function spawnGroup(
  cmd: string,
  args: string[],
  cwd: string,
  env: Record<string, string> = {},
): ChildProcess {
  // Its own process group, so a timeout also stops dev servers the command started.
  return spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...env },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function stopGroup(child: ChildProcess) {
  if (child.pid === undefined) return;
  try {
    process.kill(-child.pid, "SIGTERM");
    setTimeout(() => {
      try {
        process.kill(-(child.pid as number), "SIGKILL");
      } catch {}
    }, 5000).unref();
  } catch {}
}

/** Runs a command, logging its output. Resolves with the exit code, or null on timeout. */
function run(
  cmd: string,
  args: string[],
  cwd: string,
  log: WriteStream,
  minutes: number,
  env: Record<string, string> = {},
): Promise<number | null> {
  return capture(cmd, args, cwd, log, minutes, env).then((r) => r.code);
}

function capture(
  cmd: string,
  args: string[],
  cwd: string,
  log: WriteStream,
  minutes: number,
  env: Record<string, string> = {},
): Promise<{ code: number | null; stdout: string }> {
  return new Promise((resolve) => {
    log.write(
      `\n$ ${cmd} ${args.map((a) => (a.length > 120 ? `${a.slice(0, 117)}...` : a)).join(" ")}\n`,
    );
    const child = spawnGroup(cmd, args, cwd, env);
    let stdout = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk;
      log.write(chunk);
    });
    child.stderr?.on("data", (chunk: Buffer) => log.write(chunk));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      log.write(`\n[timed out after ${minutes} min]\n`);
      stopGroup(child);
    }, minutes * 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      // Anything the command left running in the background (dev servers) goes too.
      stopGroup(child);
      resolve({ code: timedOut ? null : code, stdout });
    });
  });
}

function parseLastJson(text: string): Record<string, unknown> | null {
  const start = text.lastIndexOf('\n{"type"');
  const candidates = [text.trim(), start >= 0 ? text.slice(start + 1).trim() : ""];
  for (const c of candidates) {
    try {
      const value = JSON.parse(c);
      if (value && typeof value === "object") return value as Record<string, unknown>;
    } catch {}
  }
  return null;
}

function newestFeature(project: string): string | null {
  const dir = join(project, "docs/features");
  if (!existsSync(dir)) return null;
  const folders = readdirSync(dir)
    .filter((name) => existsSync(join(dir, name, "spec.md")))
    .sort((a, b) => statSync(join(dir, b)).mtimeMs - statSync(join(dir, a)).mtimeMs);
  return folders[0] ?? null;
}

function git(project: string, args: string[]): string {
  try {
    return execFileSync("git", args, {
      cwd: project,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function commit(project: string, message: string, log: WriteStream) {
  git(project, ["add", "-A"]);
  const out = git(project, [
    "-c",
    "user.name=entapex eval",
    "-c",
    "user.email=eval@entapex.invalid",
    "commit",
    "-qm",
    message,
  ]);
  if (out) log.write(`${out}\n`);
}

function diffStat(project: string): string {
  const first = git(project, ["rev-list", "--max-parents=0", "HEAD"]).split("\n")[0];
  return first ? git(project, ["diff", "--stat", first, "HEAD"]) : "";
}

function repoCommit(): string {
  const sha = git(REPO, ["rev-parse", "--short", "HEAD"]);
  return git(REPO, ["status", "--porcelain"]) ? `${sha}+changes` : sha;
}

/** The model the build stage ran on, from Claude Code's JSON result. */
function modelOf(work: string): string | null {
  for (const stage of ["build", "spec"]) {
    const file = join(work, `${stage}.json`);
    if (!existsSync(file)) continue;
    const json = parseLastJson(readFileSync(file, "utf8"));
    const usage = json?.modelUsage as Record<string, { outputTokens?: number }> | undefined;
    if (!usage) continue;
    // The main model does most of the writing; small helper models do little.
    const [top] = Object.entries(usage).sort(
      (a, b) => (b[1].outputTokens ?? 0) - (a[1].outputTokens ?? 0),
    );
    if (top) return top[0];
  }
  return null;
}
