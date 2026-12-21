// Opens pages in Chromium with Playwright and reports console errors, failed requests and
// screenshots. Used by the entapex-web `check` skill.
//
//   node check-web.mjs [--base http://localhost:3000] [--sign-in] [--code 424242] [--mobile] /path ...
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const base = option("--base", "http://localhost:3000").replace(/\/$/, "");
const paths = args.filter(
  (a, i) => a.startsWith("/") && args[i - 1] !== "--base" && args[i - 1] !== "--code",
);
if (paths.length === 0) paths.push("/");

let chromium;
try {
  ({ chromium } = createRequire(join(process.cwd(), "package.json"))("playwright"));
} catch {
  console.error("Playwright isn't installed in this project. Run: pnpm add -D -w playwright");
  process.exit(2);
}

const outDir = join(process.cwd(), ".entapex", "screenshots");
mkdirSync(outDir, { recursive: true });

let browser;
try {
  browser = await chromium.launch();
} catch (error) {
  if (!/Executable doesn't exist|playwright install/i.test(String(error))) throw error;
  // First run: download Chromium for this project's Playwright version.
  console.log("Downloading Chromium for Playwright (first run only)…");
  const install = spawnSync("pnpm", ["exec", "playwright", "install", "chromium"], {
    stdio: "inherit",
  });
  if (install.status !== 0) process.exit(2);
  browser = await chromium.launch();
}
const sizes = [{ name: "desktop", width: 1280, height: 800 }];
if (flag("--mobile")) sizes.push({ name: "mobile", width: 390, height: 844 });

let failed = false;
for (const size of sizes) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
  });
  const page = await context.newPage();
  let problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("requestfailed", (req) => {
    // Next.js cancels prefetches when it navigates; those aren't real failures.
    if (req.failure()?.errorText !== "net::ERR_ABORTED")
      problems.push(`request failed: ${req.method()} ${req.url()} (${req.failure()?.errorText})`);
  });
  page.on("response", (res) => {
    if (res.status() >= 500) problems.push(`HTTP ${res.status()}: ${res.url()}`);
  });

  if (flag("--sign-in")) {
    // The app's own sign-in form on /: email, then the one-time code.
    const email = `check-${Date.now()}@example.com`;
    await page.goto(`${base}/`);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Continue with email" }).click();
    await page.getByLabel("Code").waitFor({ timeout: 20_000 });
    await page.getByLabel("Code").fill(await signInCode(email));
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    // The form goes away once signed in, whatever the app shows next.
    await page
      .getByLabel("Code")
      .waitFor({ state: "hidden", timeout: 20_000 })
      .then(() => console.log(`signed in as ${email}`))
      .catch(() => problems.push("sign-in: still on the code form after 20s"));
  }

  for (const path of paths) {
    problems = [];
    await page.goto(`${base}${path}`, { waitUntil: "networkidle" }).catch((error) => {
      problems.push(`navigation: ${error.message}`);
    });
    const file = join(
      outDir,
      `${size.name}${path === "/" ? "-home" : path.replace(/\//g, "-")}.png`,
    );
    await page.screenshot({ path: file, fullPage: true });
    const title = await page.title();
    const ok = problems.length === 0;
    if (!ok) failed = true;
    console.log(
      `${ok ? "✔" : "✖"} [${size.name}] ${path} → ${new URL(page.url()).pathname} "${title}"`,
    );
    for (const problem of problems) console.log(`    ${problem}`);
    console.log(`    screenshot: ${file}`);
  }
  await context.close();
}

await browser.close();
process.exit(failed ? 1 : 0);

/**
 * The code for a test sign-in: from local Supabase's inbox (Mailpit) when it runs, otherwise
 * --code, by default 424242, which Better Auth and Convex Auth accept when the app was started
 * with AUTH_TEST_OTP=424242 (never in production).
 */
async function signInCode(email) {
  const inbox = "http://127.0.0.1:54324/api/v1";
  const reachable = await fetch(`${inbox}/info`).then(
    (res) => res.ok,
    () => false,
  );
  if (!reachable) return option("--code", "424242");
  for (let attempt = 0; attempt < 30; attempt++) {
    const search = await fetch(`${inbox}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = await search.json();
    if (messages[0]) {
      const message = await (await fetch(`${inbox}/message/${messages[0].ID}`)).json();
      const text = `${message.Text ?? ""} ${(message.HTML ?? "").replace(/<[^>]+>/g, " ")}`;
      const code = /\b(\d{6})\b/.exec(text)?.[1];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return option("--code", "424242");
}
