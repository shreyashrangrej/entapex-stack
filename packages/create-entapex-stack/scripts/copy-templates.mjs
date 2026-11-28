// Copies the repo's templates/ folder into this package before it is packed for npm.
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("../../../templates", import.meta.url));
const to = fileURLToPath(new URL("../templates", import.meta.url));

rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log(`Copied templates into ${to}`);
