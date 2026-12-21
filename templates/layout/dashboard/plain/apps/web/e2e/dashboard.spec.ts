import { expect, test } from "@playwright/test";

test("the sidebar and Ctrl+K open each page, and the theme can be changed", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("navigation", { name: "Main" });
  await expect(main.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");

  await main.getByRole("link", { name: "New page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "New page" })).toBeVisible();
  await expect(main.getByRole("link", { name: "New page" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Find a page or an action").fill("appear");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Appearance" })).toBeVisible();

  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
});
