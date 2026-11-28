// Hooks for coding agents. Each agent's own settings call this one script:
//
//   node scripts/agent-hooks.mjs <agent> <event>
//
//   protect  before an edit: refuse to hand-edit files that tools generate
//   format   after an edit: format the file with Biome
//   check    before the agent finishes: run `pnpm check` and send any errors back to fix
//
// Agents: claude (.claude/settings.json), codex (.codex/hooks.json),
// gemini (.gemini/settings.json), cursor (.cursor/hooks.json).
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const [agent, event] = process.argv.slice(2);
const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root =
  process.env.CLAUDE_PROJECT_DIR ??
  process.env.GEMINI_PROJECT_DIR ??
  input.workspace_roots?.[0] ??
  input.cwd ??
  process.cwd();

const RULES = [
  [
    /^packages\/db\/drizzle\//,
    "Migrations are generated. Change the schema in packages/db/src/schema, then run `pnpm --filter <project>/db db:generate --name <change>`.",
  ],
  [
    /^apps\/server\/convex\/_generated\//,
    "Convex generates these. `pnpm dev` (convex dev) updates them, or run `pnpm --filter <project>/server codegen`.",
  ],
  [/(^|\/)pnpm-lock\.yaml$/, "pnpm manages the lockfile. Use `pnpm add` or `pnpm remove` instead."],
  [/(^|\/)uniwind-types\.d\.ts$/, "Uniwind generates this file when Metro runs."],
  [/(^|\/)next-env\.d\.ts$/, "Next.js generates this file."],
  [/(^|\/)\.data\//, "These are local database files. Change data through the app or a migration."],
];

function editedFile() {
  const file = input.tool_input?.file_path ?? input.tool_input?.path ?? input.file_path;
  return typeof file === "string" ? file : null;
}

function pnpm(args) {
  return spawnSync("pnpm", args, { cwd: root, encoding: "utf8" });
}

if (event === "protect") {
  const file = editedFile();
  if (!file) process.exit(0);
  const path = relative(root, resolve(root, file)).split("\\").join("/");
  const rule = RULES.find(([pattern]) => pattern.test(path));
  if (!rule) process.exit(0);
  const reason = `Blocked edit to ${path}. ${rule[1]}`;
  if (agent === "cursor") {
    console.log(
      JSON.stringify({ permission: "deny", user_message: reason, agent_message: reason }),
    );
    process.exit(0);
  }
  console.error(reason);
  process.exit(2);
}

if (event === "format") {
  const file = editedFile();
  if (file) pnpm(["exec", "biome", "check", "--write", "--no-errors-on-unmatched", file]);
  process.exit(0);
}

if (event === "check") {
  // Already continuing because of this hook: let the agent stop instead of looping forever.
  if (input.stop_hook_active) process.exit(0);
  if (agent === "cursor" && input.status && input.status !== "completed") process.exit(0);
  if (agent === "gemini" && tooManyAttempts()) process.exit(0);

  const status = spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" });
  if (status.status !== 0 || status.stdout.trim() === "") process.exit(0);

  pnpm(["format"]);
  const check = pnpm(["check"]);
  // Remembered for the Claude Code status line (scripts/statusline.mjs).
  try {
    mkdirSync(join(root, ".entapex"), { recursive: true });
    writeFileSync(
      join(root, ".entapex/check.json"),
      JSON.stringify({ ok: check.status === 0, at: new Date().toISOString() }),
    );
  } catch {}
  if (check.status === 0) {
    if (agent === "gemini") resetAttempts();
    process.exit(0);
  }

  // Keep the lines that name a problem (type errors, Biome diagnostics); fall back to the tail.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: strips terminal colour codes
  const lines = `${check.stdout}\n${check.stderr}`.replace(/\x1b\[[0-9;]*m/g, "").split("\n");
  const problems = lines.filter((line) => /error TS\d+|\berror\b|×|━━/.test(line)).slice(0, 40);
  const message = `pnpm check failed. Fix these problems before you finish:\n\n${(problems.length ? problems : lines.slice(-40)).join("\n")}`;

  if (agent === "cursor") {
    console.log(JSON.stringify({ followup_message: message }));
    process.exit(0);
  }
  console.error(message);
  process.exit(2);
}

process.exit(0);

// Gemini CLI retries after every failed check and doesn't say when it is retrying, so stop
// asking after three failures in a row in one session.
function attemptsFile() {
  return join(tmpdir(), `agent-hooks-${String(input.session_id ?? "session").replace(/\W/g, "")}`);
}

function tooManyAttempts() {
  let count = 0;
  try {
    count = Number(readFileSync(attemptsFile(), "utf8")) || 0;
  } catch {}
  writeFileSync(attemptsFile(), String(count + 1));
  return count >= 3;
}

function resetAttempts() {
  try {
    writeFileSync(attemptsFile(), "0");
  } catch {}
}
