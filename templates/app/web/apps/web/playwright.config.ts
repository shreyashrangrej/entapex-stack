import { defineConfig, devices } from "@playwright/test";

/**
 * Tests sign in with this code: the servers Playwright starts accept it for any email (only
 * outside production). Providers that email codes themselves read the real code instead.
 */
export const TEST_CODE = "424242";

/**
 * Browser tests for the web app (`pnpm e2e`). They start `pnpm dev` for the whole project
 * (web app and backend) unless it is already running.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  // The dev server compiles each page on its first visit, which takes a while on a cold machine.
  expect: { timeout: 20_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm --dir ../.. dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    // Stop the servers `pnpm dev` started, not only pnpm itself.
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    env: { AUTH_TEST_OTP: TEST_CODE },
  },
});
