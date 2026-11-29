import { readdirSync, readFileSync } from "node:fs";
import type { Product } from "./types.ts";

/** The setup a new project gets with no flags: web + Android, Drizzle on Neon, Better Auth. */
export const DEFAULT_SETUP = "web-android-drizzle-neon-better-auth";

const DIR = new URL("../products/", import.meta.url);
const DIFFICULTY = ["easy", "medium", "hard"] as const;

/** Reads evals/products/<id>.md: frontmatter (title, summary, difficulty), then the prompt. */
export function parseProduct(id: string, text: string): Product {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${id}.md needs a frontmatter block`);
  const fields = new Map<string, string>();
  for (const line of (match[1] as string).split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) fields.set(line.slice(0, at).trim(), line.slice(at + 1).trim());
  }
  const difficulty = fields.get("difficulty") as Product["difficulty"];
  if (!DIFFICULTY.includes(difficulty))
    throw new Error(`${id}.md: difficulty must be easy, medium or hard`);
  const prompt = (match[2] as string).trim().replace(/\s*\n\s*/g, " ");
  const title = fields.get("title");
  const summary = fields.get("summary");
  if (!title || !summary || !prompt)
    throw new Error(`${id}.md needs a title, a summary and a prompt`);
  return { id, title, summary, difficulty, prompt };
}

export function loadProducts(): Product[] {
  return readdirSync(DIR)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) => {
      const id = file.slice(0, -3);
      return parseProduct(id, readFileSync(new URL(file, DIR), "utf8"));
    });
}
