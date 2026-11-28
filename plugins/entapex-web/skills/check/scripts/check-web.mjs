// Opens pages in Chromium with Playwright and reports console errors, failed requests and
// screenshots. Used by the entapex-web `check` skill.
//
//   node check-web.mjs [--base http://localhost:3000] [--sign-up] [--mobile] /path ...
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
const paths = args.filter((a, i) => a.startsWith("/") && args[i - 1] !== "--base");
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

  if (flag("--sign-up")) {
    const stamp = Date.now();
    await page.goto(`${base}/sign-up`);
    const name = page.locator("#name");
    if (await name.count()) await name.fill("Test User");
    const identifier = page.locator("#identifier");
    const byEmail = (await identifier.getAttribute("type")) === "email";
    await identifier.fill(byEmail ? `test-${stamp}@example.com` : `test-${stamp}`);
    await page.locator("#password").fill("test-password-1");
    await page.getByRole("button", { name: /create account/i }).click();
    await page
      .waitForURL((url) => !url.pathname.startsWith("/sign-up"), { timeout: 20_000 })
      .catch(() => {
        problems.push("sign-up: still on /sign-up after 20s");
      });
    console.log(`signed up as test-${stamp}${byEmail ? "@example.com" : ""}`);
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
