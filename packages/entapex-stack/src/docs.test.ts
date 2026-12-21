import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeConfig } from "@entapex/stack-config";
import { expect, it } from "vitest";
import { findPluginsDir } from "./plugins";
import { skillFiles } from "./skills";

const page = readFileSync(
  fileURLToPath(new URL("../../../apps/web/content/docs/skills-and-commands.mdx", import.meta.url)),
  "utf8",
);
const rows = page.split("\n").filter((line) => line.startsWith("| `"));
const plugins = findPluginsDir();
const files = readdirSync(plugins, { recursive: true, encoding: "utf8" });

it("the docs list exactly the plugin commands that exist, and which ones only people run", () => {
  const actual = files
    .filter((file) => file.endsWith("SKILL.md"))
    .map((file) => {
      const [plugin, , skill] = file.split(/[\\/]/);
      const manual = /^disable-model-invocation: true$/m.test(
        readFileSync(join(plugins, file), "utf8"),
      );
      return `/${plugin}:${skill}${manual ? " manual" : ""}`;
    });
  const documented = rows.flatMap((row) => {
    const command = row.match(/^\| `(\/entapex[\w-]*:[\w-]+)/)?.[1];
    return command ? [command + (row.includes("**Only when you run it**") ? " manual" : "")] : [];
  });
  expect(documented.sort()).toEqual(actual.sort());
});

it("the docs list every plugin, subagent and project skill", () => {
  const names = [
    ...readdirSync(plugins),
    ...files.filter((f) => /[\\/]agents[\\/].+\.md$/.test(f)).map((f) => basename(f, ".md")),
    ...[...skillFiles(normalizeConfig({ name: "docs" })).keys()].map((f) => basename(dirname(f))),
  ];
  for (const name of names)
    expect(
      rows.some((row) => row.startsWith(`| \`${name}\` |`)),
      name,
    ).toBe(true);
});
