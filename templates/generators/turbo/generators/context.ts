import type { Field, Names } from "./names";

export type Part = "table" | "endpoint" | "page" | "screen";

/** What a backend's generator gets for one run. */
export interface Context {
  root: string;
  /** "@my-app", the scope of the project's packages. */
  scope: string;
  /** The stack in entapex.json (backend, auth, platforms…). */
  stack: { backend: string; auth: string; platforms: string[] };
  n: Names;
  fields: Field[];
  parts: Part[];
  /** Creates a file. Fails if it exists. */
  write: (path: string, content: string) => void;
  /** Changes a file. */
  edit: (path: string, change: (text: string) => string) => void;
  exists: (path: string) => boolean;
  /** Runs pnpm in the project root. Throws on failure. */
  pnpm: (args: string[]) => void;
  /** Shown to whoever ran the generator. */
  notes: string[];
}

/** One per backend, in turbo/generators/backend.ts. Pages and screens are shared (ui.ts). */
export interface Backend {
  /** What `pnpm gen table` and `pnpm gen endpoint` say they create. */
  describe: { table: string; endpoint: string };
  table: (ctx: Context) => void;
  endpoint: (ctx: Context) => void;
  /** The data hook (hooks/use-<name>.ts) that both apps' screens use. */
  hook: (ctx: Context) => string;
  /** After the files are written: migrations, code generation. */
  finish: (ctx: Context) => void;
  /** A command that proves the new API works, or null. */
  tryIt: (ctx: Context) => string | null;
}

/** Inserts text before a marker line, or throws a message that says what to do by hand. */
export function insertBefore(text: string, marker: string, insert: string, file: string): string {
  if (!text.includes(marker)) {
    throw new Error(
      `The "${marker.trim()}" line is missing from ${file}. Add this by hand:\n${insert}`,
    );
  }
  return text.replace(marker, `${insert}${marker}`);
}
