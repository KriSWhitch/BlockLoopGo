import { expect, test } from "@playwright/test";

test("mounts and updates shared controls, playfield and preferences without Endless", async ({ page }) => {
  await page.goto("/shared-consumer");
  await expect(page.getByRole("heading", { name: "Independent playfield" })).toBeVisible();
  const canvas = page.getByRole("img", { name: "Independent canvas" }).locator("canvas");
  await expect(canvas).toBeVisible();
  await page.getByRole("button", { name: "Jump" }).focus();
  await page.keyboard.down("Space");
  await expect(page.getByLabel("Sample offset")).toHaveText("0.2");
  await page.keyboard.up("Space");
  await expect(page.getByLabel("Sample offset")).toHaveText("0");
  await page.getByLabel("Theme").selectOption("light");
  await expect(page.locator("main")).toHaveAttribute("data-theme", "light");
  await expect(canvas).toBeVisible();
  await expect(page.getByText("ENDLESS MODE")).toHaveCount(0);
});
