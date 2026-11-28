import { spawnSync } from "node:child_process";

/** Runs a Convex function. Returns { ok, value } or { ok: false, error }. */
export function convexRun(name, args, as) {
  const cli = ["exec", "convex", "run", name, JSON.stringify(args ?? {})];
  if (as) cli.push("--identity", JSON.stringify(as));
  const out = spawnSync("pnpm", cli, { encoding: "utf8" });
  if (out.status !== 0) {
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strips terminal colour codes
    const lines = `${out.stderr}\n${out.stdout}`.replace(/\x1b\[[0-9;]*m/g, "").split("\n");
    const error =
      lines.find((line) => line.startsWith("Uncaught")) ??
      lines.find((line) => /ArgumentValidationError|Error:/.test(line)) ??
      lines.find((line) => line.trim());
    return { ok: false, error: (error ?? "Failed").replace(/^(Uncaught |✖ )/, "").trim() };
  }
  const text = out.stdout.trim();
  try {
    return { ok: true, value: text ? JSON.parse(text) : null };
  } catch {
    return { ok: true, value: text };
  }
}
