// Claude Code status line: the feature being built, its plan progress, the last pnpm check,
// the git branch and the session's cost. Configured in .claude/settings.json (statusLine).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const root = input.workspace?.project_dir ?? process.cwd();
const parts = [];

// The newest feature in docs/features with a plan: "shopping-list 3/5".
const features = join(root, "docs/features");
if (existsSync(features)) {
  const newest = readdirSync(features)
    .map((name) => join(features, name, "plan.md"))
    .filter((plan) => existsSync(plan))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  if (newest) {
    const plan = readFileSync(newest, "utf8");
    const done = (plan.match(/^- \[x\]/gim) ?? []).length;
    const total = done + (plan.match(/^- \[ \]/gm) ?? []).length;
    parts.push(`${newest.split("/").at(-2)} ${done}/${total}`);
  }
}

// The last `pnpm check` run by the agent hooks (scripts/agent-hooks.mjs).
const check = join(root, ".entapex/check.json");
if (existsSync(check)) {
  const { ok } = JSON.parse(readFileSync(check, "utf8"));
  parts.push(ok ? "check ✔" : "check ✖");
}

try {
  const branch = execFileSync("git", ["branch", "--show-current"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (branch.trim()) parts.push(branch.trim());
} catch {}

const cost = input.cost?.total_cost_usd;
if (typeof cost === "number") parts.push(`$${cost.toFixed(2)}`);

console.log(["entapex", ...parts].join(" · "));
