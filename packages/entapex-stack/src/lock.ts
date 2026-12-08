import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * entapex.lock.json records a fingerprint of every file the CLI wrote, as it wrote it. `upgrade`
 * compares against it to tell files you changed (left alone) from files you didn't (safe to
 * update). Committed with the project; don't edit it by hand.
 */
export const LOCK_FILE = "entapex.lock.json";

export interface Lock {
  /** The CLI version that last wrote the project's files. */
  version: string;
  /** Project-relative path → sha256 of the content the CLI wrote. */
  files: Record<string, string>;
}

/** Files the CLI writes but never tracks: local secrets, and the files it manages itself. */
export function tracked(path: string): boolean {
  const name = path.split("/").at(-1) ?? path;
  if (name === ".env" || /^\.env\..*local$/.test(name)) return false;
  return path !== LOCK_FILE && path !== "entapex.json";
}

export function fingerprint(content: Buffer | string): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Fingerprints of the given files as they are on disk now. Missing files are skipped. */
export function fingerprints(dir: string, paths: Iterable<string>): Record<string, string> {
  const files: Record<string, string> = {};
  for (const path of [...paths].filter(tracked).sort()) {
    const file = join(dir, path);
    if (existsSync(file)) files[path] = fingerprint(readFileSync(file));
  }
  return files;
}

export function readLock(dir: string): Lock | null {
  const file = join(dir, LOCK_FILE);
  if (!existsSync(file)) return null;
  try {
    const lock = JSON.parse(readFileSync(file, "utf8")) as Lock;
    return lock && typeof lock.files === "object" ? lock : null;
  } catch {
    return null;
  }
}

export function writeLock(dir: string, lock: Lock): void {
  writeFileSync(join(dir, LOCK_FILE), `${JSON.stringify(lock, null, 2)}\n`);
}
