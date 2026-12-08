import { expect, test } from "@playwright/test";
import { signInCode } from "./sign-in-code";

// Signing in end to end: a new email gets a code, the code signs it in, the session survives a
// reload, and signing out returns to the sign-in form.
test("a new user can sign in with an email code and sign out", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Continue with email" }).click();

  await expect(page.getByText("Check your email")).toBeVisible();
  await page.getByLabel("Code").fill(await signInCode(email));
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByText(email).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("a wrong code is refused", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill(`e2e-wrong-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Continue with email" }).click();
  await page.getByLabel("Code").fill("111111");
  await page.getByRole("button", { name: "Continue" }).click();
  // The form's own error; Next.js also has an empty, hidden role="alert" for route changes.
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
});
