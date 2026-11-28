import { expect, test } from "@playwright/test";

// The sample feature, end to end: sign up, add a todo, tick it, and keep it after a reload.
test("a new user can sign up and manage todos", async ({ page }) => {
  const stamp = Date.now();
  await page.goto("/sign-up");
  const name = page.locator("#name");
  if (await name.count()) await name.fill("Test User");
  const identifier = page.locator("#identifier");
  const byEmail = (await identifier.getAttribute("type")) === "email";
  await identifier.fill(byEmail ? `e2e-${stamp}@example.com` : `e2e-${stamp}`);
  await page.locator("#password").fill("test-password-1");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/todos/);
  await page.getByLabel("New todo").fill("Write the first test");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText("Write the first test")).toBeVisible();

  await page.getByRole("checkbox").first().click();
  await page.reload();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
});
