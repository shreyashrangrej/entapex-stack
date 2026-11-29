// `pnpm dev` for the Convex backend:
//   1. the first time, creates a local Convex deployment on this computer (no account needed;
//      `pnpm --filter <name>/server exec convex login` moves it to the cloud later),
//   2. copies the settings in apps/server/.env into the deployment (`convex env set`),
//   3. creates the secrets the auth setup needs, once (scripts/secrets.mjs),
//   4. runs `convex dev`, which pushes convex/ on every save and prints the functions' logs
//      (where sign-in codes show up until an email service is set up).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { secrets } from "./secrets.mjs";

const convex = (args, options = {}) =>
  spawnSync("pnpm", ["exec", "convex", ...args], { encoding: "utf8", ...options });

if (!existsSync(".env.local")) {
  console.log("Creating a local Convex deployment for this project…");
  // The first push can fail until the settings below are copied in; the deployment exists anyway.
  convex(["dev", "--once", "--tail-logs", "disable"], { stdio: ["ignore", "inherit", "inherit"] });
  if (!existsSync(".env.local")) process.exit(1);
}

const settings = existsSync(".env")
  ? readFileSync(".env", "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)])
  : [];

const isSet = (name) => {
  const current = convex(["env", "get", name]);
  return current.status === 0 && current.stdout.trim() !== "";
};

/** Settings that are fine to leave empty: sign-in works without them (see .env.example). */
const OPTIONAL = new Set([
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "WORKOS_API_KEY",
]);

for (const [name, value] of settings) {
  if (!value && OPTIONAL.has(name)) {
    if (isSet(name)) convex(["env", "remove", name]);
    continue;
  }
  if (value) {
    const set = convex(["env", "set", "--", name, value]);
    if (set.status !== 0) console.warn(`Couldn't copy ${name} into Convex:\n${set.stderr}`);
    continue;
  }
  // Not filled in yet. Convex won't deploy while a setting its auth config uses is unset, so
  // give it an obviously fake value: the app runs, and sign-in works once the real value is in.
  if (isSet(name)) continue;
  convex(["env", "set", "--", name, placeholder(name)]);
  console.warn(`${name} is empty in apps/server/.env. Sign-in won't work until you fill it in.`);
}

for (const [name, make] of Object.entries(secrets)) {
  if (isSet(name)) continue;
  const set = convex(["env", "set", "--", name, make()]);
  if (set.status !== 0) console.warn(`Couldn't create ${name} in Convex:\n${set.stderr}`);
  else console.log(`Created ${name} in your Convex deployment.`);
}

// Browser tests start `pnpm dev` with AUTH_TEST_OTP, a sign-in code that always works (never in
// production). Copy it in for that run, and take it out again on a normal `pnpm dev`.
if (process.env.AUTH_TEST_OTP)
  convex(["env", "set", "--", "AUTH_TEST_OTP", process.env.AUTH_TEST_OTP]);
else if (isSet("AUTH_TEST_OTP")) convex(["env", "remove", "AUTH_TEST_OTP"]);

const dev = spawn("pnpm", ["exec", "convex", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
});
dev.on("exit", (code) => process.exit(code ?? 0));

function placeholder(name) {
  if (/URL|DOMAIN/.test(name)) return "https://not-configured.invalid";
  return `not-configured-${name.toLowerCase().replaceAll("_", "-")}`;
}
