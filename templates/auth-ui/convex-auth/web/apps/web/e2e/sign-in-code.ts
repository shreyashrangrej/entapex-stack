import { TEST_CODE } from "../playwright.config";

/**
 * The sign-in code for an email in tests. Playwright starts the servers with AUTH_TEST_OTP set,
 * so every code is TEST_CODE (never in production). If you already run `pnpm dev`, Playwright
 * reuses it: start it as `AUTH_TEST_OTP=424242 pnpm dev` for these tests to pass.
 */
export async function signInCode(_email: string): Promise<string> {
  return TEST_CODE;
}
