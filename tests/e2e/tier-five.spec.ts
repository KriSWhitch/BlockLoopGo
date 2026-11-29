import { expect, test } from "@playwright/test";

test("development fixture starts the real game UI at tier five", async ({ page }) => {
  await page.goto("/?fixture=tier5");
  await expect(page.locator(".run-state")).toHaveAttribute("data-tier", "5");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
});
