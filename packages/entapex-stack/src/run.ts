import { spawn, spawnSync } from "node:child_process";

export interface RunResult {
  ok: boolean;
  output: string;
}

/**
 * Runs a command and captures its output, so it can be shown only if something fails.
 * `input` is written to the command's stdin (secrets, JSON bodies).
 */
export function run(
  command: string,
  args: string[],
  cwd: string,
  input?: string,
): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    });
    if (input !== undefined) child.stdin?.end(input);
    let output = "";
    child.stdout?.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr?.on("data", (chunk) => {
      output += chunk;
    });
    child.on("error", (error) => resolve({ ok: false, output: `${output}\n${error.message}` }));
    child.on("close", (code) => resolve({ ok: code === 0, output }));
  });
}

/** The installed pnpm version, or null when pnpm is not on the PATH. */
export function pnpmVersion(): string | null {
  const result = spawnSync("pnpm", ["--version"], { encoding: "utf8" });
  if (result.status !== 0) return null;
  const version = result.stdout.trim();
  return /^\d+\.\d+\.\d+/.test(version) ? version : null;
}

/** Last lines of a command's output, for error messages. */
export function tail(output: string, lines = 15): string {
  return output.trim().split("\n").slice(-lines).join("\n");
}
