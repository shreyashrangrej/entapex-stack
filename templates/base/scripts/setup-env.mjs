// Creates each app's .env from its .env.example when it's missing, with fresh random values for
// secrets the project makes itself (names with SECRET or PASSWORD). Values you get from a
// dashboard stay empty. Run after cloning, and in CI: pnpm env:setup
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

for (const app of existsSync("apps") ? readdirSync("apps") : []) {
  const example = join("apps", app, ".env.example");
  const target = join("apps", app, ".env");
  if (!existsSync(example) || existsSync(target)) continue;
  const lines = readFileSync(example, "utf8")
    .split("\n")
    .map((line) => {
      const match = line.match(/^([A-Z0-9_]+)=$/);
      if (match && /SECRET|PASSWORD/.test(match[1])) {
        return `${match[1]}=${randomBytes(32).toString("base64url")}`;
      }
      return line;
    });
  writeFileSync(target, lines.join("\n"));
  console.log(`Created ${target}`);
}
