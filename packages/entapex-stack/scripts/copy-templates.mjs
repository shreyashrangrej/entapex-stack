// Copies the repo's templates/ and plugins/ folders into this package before it is packed for
// npm: the CLI copies templates into new projects, and plugin skills for agents without plugins.
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

for (const folder of ["templates", "plugins"]) {
  const from = fileURLToPath(new URL(`../../../${folder}`, import.meta.url));
  const to = fileURLToPath(new URL(`../${folder}`, import.meta.url));
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  console.log(`Copied ${folder} into ${to}`);
}
