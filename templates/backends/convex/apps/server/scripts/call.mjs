// `pnpm api` for Convex: calls your functions as a signed-in test user, the way the apps do.
//
//   pnpm api todos.create '{"title":"Hello"}' todos.list
//   pnpm api todos.create '{"title":"Mine"}' as:other todos.list    another user sees nothing
//   pnpm api as:nobody todos.list                                    signed out: refused
//   pnpm api todos.create '{"title":"Hi"}' todos.remove '{"id":"$last"}'
//
// `todos.create` is the `create` function in convex/todos.ts. A function name may be followed
// by its arguments as JSON; inside it "$last" is the previous result and "$last.<field>" one
// of its fields. `as:<name>` switches user and `as:nobody` signs out. Exits with 1 if any call
// fails. Calls run against your dev deployment (the one `pnpm dev` uses), so test users and
// their data stay there; their ids start with "test".
import { existsSync } from "node:fs";
import { convexRun } from "./convex-run.mjs";
import { identityFor } from "./test-identity.mjs";

const steps = process.argv.slice(2).filter((arg) => arg !== "--");
if (steps.length === 0) {
  console.error("Usage: pnpm api <module.function> [json args] ... e.g. pnpm api todos.list");
  process.exit(1);
}

if (!existsSync(".env.local")) {
  console.error("No Convex deployment yet. Run `pnpm dev` once: it creates a local one.");
  process.exit(1);
}

const results = [];
let failed = 0;
let user = "test";
let identity = await identityFor(user);

function withLast(json) {
  const latest = results.at(-1);
  const source = Array.isArray(latest) ? latest[0] : latest;
  return json
    .replace(/"\$last\.(\w+)"/g, (_, field) => JSON.stringify(source?.[field] ?? null))
    .replace(/"\$last"/g, JSON.stringify(latest ?? null));
}

for (let i = 0; i < steps.length; i++) {
  const step = steps[i];
  if (step.startsWith("as:")) {
    user = step.slice(3);
    identity = user === "nobody" ? null : await identityFor(user);
    continue;
  }
  let args = {};
  const next = steps[i + 1];
  if (next !== undefined && /^\s*[[{"]/.test(next)) {
    args = JSON.parse(withLast(next));
    i++;
  }
  const fn = step.replace(/\.(\w+)$/, ":$1");
  const label = `${step}${Object.keys(args).length ? ` ${JSON.stringify(args)}` : ""} (as ${user})`;
  const result = convexRun(fn, args, identity);
  if (!result.ok) {
    failed++;
    console.log(`✖ ${label}\n  ${result.error}\n`);
    continue;
  }
  if (result.value !== null) results.push(result.value);
  const shown = JSON.stringify(result.value, null, 2) ?? "(no result)";
  console.log(`✔ ${label}\n${shown.replace(/^/gm, "  ")}\n`);
}

process.exit(failed ? 1 : 0);
