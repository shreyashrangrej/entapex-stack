// End-to-end test: creates real projects with the built CLI, then installs, checks and builds
// each one. Slow (every project runs pnpm install), so it is not part of `pnpm test`.
//
//   pnpm --filter entapex-stack test:e2e                      every setup
//   pnpm --filter entapex-stack test:e2e web-convex-clerk      one setup
//   pnpm --filter entapex-stack test:e2e "android-*"           setups starting with android-
//
// E2E_JOBS sets how many projects are built at once (default 2). The setups come from
// src/setups.ts: every platform, backend, Postgres host and auth combination.
import { spawn } from "node:child_process";
import { createWriteStream, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setups } from "../dist/setups.mjs";

const cli = fileURLToPath(new URL("../dist/index.mjs", import.meta.url));
const patterns = process.argv.slice(2);
const matches = (name) =>
  patterns.length === 0 ||
  patterns.some((p) => (p.endsWith("*") ? name.startsWith(p.slice(0, -1)) : name === p));
const chosen = setups().filter((s) => matches(s.name));
if (chosen.length === 0) {
  console.error(`No setup matches ${patterns.join(" ")}.`);
  process.exit(1);
}

const jobs = Number(process.env.E2E_JOBS ?? 2);
const root = mkdtempSync(join(tmpdir(), "entapex-e2e-"));
console.log(`Building ${chosen.length} setup(s), ${jobs} at a time, in ${root}`);

function run(cmd, args, cwd, log) {
  return new Promise((resolve) => {
    log.write(`\n$ ${cmd} ${args.join(" ")}\n`);
    const child = spawn(cmd, args, { cwd, env: { ...process.env, CI: "1" } });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

/** The steps for one setup. Each is [command, args, expectFailure?]. */
function steps({ name, config }) {
  const list = [["pnpm", ["check"]]];
  // A generated feature must pass the same checks, on every backend (no backend has no generators).
  if (config.backend !== "none")
    list.push(
      [
        "pnpm",
        [
          "gen",
          "feature",
          "--args",
          "notes",
          "title:text,body:text?,pinned:boolean,due:timestamp,count:integer?",
        ],
      ],
      ["pnpm", ["check"]],
    );
  if (config.backend === "drizzle") {
    // pnpm api needs no running services here, so check the API really works.
    list.push(
      [
        "pnpm",
        [
          "api",
          "notes.create",
          '{"title":"Hello","due":"2026-12-01T10:00:00.000Z"}',
          "notes.update",
          '{"id":"$last.id","pinned":true}',
          "notes.list",
          "account.me",
          "as:other",
          "notes.list",
        ],
      ],
      ["pnpm", ["api", "as:nobody", "notes.list"], true],
    );
  }
  list.push(["pnpm", ["build"]]);
  // Each host's own build: the Worker bundles (OpenNext for the web app) or the Docker images.
  const web = config.platforms.includes("web");
  const server = config.backend === "drizzle";
  if (config.hosting === "cloudflare-workers") {
    if (server)
      list.push([
        "pnpm",
        [
          "--filter",
          `@${name}/server`,
          "exec",
          "wrangler",
          "deploy",
          "--dry-run",
          "--outdir",
          "dist",
        ],
      ]);
    if (web)
      list.push(["pnpm", ["--filter", `@${name}/web`, "exec", "opennextjs-cloudflare", "build"]]);
  }
  if (config.hosting === "docker") {
    if (server)
      list.push(["docker", ["build", "-f", "apps/server/Dockerfile", "-t", `${name}-server`, "."]]);
    if (web)
      list.push([
        "docker",
        [
          "build",
          "-f",
          "apps/web/Dockerfile",
          "--secret",
          "id=web_env,src=apps/web/.env",
          "-t",
          `${name}-web`,
          ".",
        ],
      ]);
  }
  for (const platform of config.platforms.filter((p) => p !== "web")) {
    // Bundles the phone app with Metro, which catches imports that only fail at bundle time.
    // --no-bytecode skips Hermes, whose compiler doesn't run on every machine.
    list.push([
      "pnpm",
      [
        "--filter",
        `@${name}/mobile`,
        "exec",
        "expo",
        "export",
        "--platform",
        platform,
        "--no-bytecode",
        "--output-dir",
        `dist-${platform}`,
      ],
    ]);
  }
  return list;
}

async function build(setup) {
  const logPath = join(root, `${setup.name}.log`);
  const log = createWriteStream(logPath);
  const dir = join(root, setup.name);
  const started = Date.now();
  let failed = await run("node", [cli, ...setup.args, "--no-git"], root, log);
  for (const [cmd, args, expectFailure] of failed ? [] : steps(setup)) {
    const code = await run(cmd, args, dir, log);
    if (expectFailure ? code === 0 : code !== 0) {
      log.write(expectFailure ? "\n✖ expected this command to fail\n" : `\n✖ exit ${code}\n`);
      failed = 1;
      break;
    }
  }
  await new Promise((resolve) => log.end(resolve));
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`${failed ? "✖" : "✔"} ${setup.name} (${seconds}s)`);
  if (failed) {
    const tail = readFileSync(logPath, "utf8").split("\n").slice(-40).join("\n");
    console.log(`  log: ${logPath}\n${tail.replace(/^/gm, "  │ ")}`);
  } else {
    rmSync(dir, { recursive: true, force: true });
  }
  return !failed;
}

const queue = [...chosen];
const results = [];
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    while (queue.length) {
      const setup = queue.shift();
      results.push({ name: setup.name, ok: await build(setup) });
    }
  }),
);

const failures = results.filter((r) => !r.ok);
if (failures.length) {
  console.error(
    `\n${failures.length} of ${results.length} setup(s) failed: ${failures.map((f) => f.name).join(", ")}`,
  );
  console.error(`Logs and projects are in ${root}`);
  process.exit(1);
}
rmSync(root, { recursive: true, force: true });
console.log(`\nAll ${results.length} setups created, checked and built.`);
