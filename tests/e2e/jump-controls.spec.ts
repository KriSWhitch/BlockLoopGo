import { expect, test } from "@playwright/test";

test("Jump is the only movement control and navigation keeps its own focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run", exact: true }).press("Enter");

  const game = page.getByRole("region", { name: "Block Loop Go", exact: true });
  const jump = game.getByRole("button", { name: "Jump", exact: true });
  await expect(jump).toBeFocused();
  await expect(game.getByRole("button")).toHaveCount(4);
  await expect(game.getByRole("button", { name: "Read current score", exact: true })).toBeAttached();

  const settings = game.getByRole("button", { name: "Settings", exact: true });
  await settings.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeFocused();
  await expect(jump).toHaveCount(0);

  await page.getByRole("button", { name: "Back", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Paused", exact: true })).toBeVisible();
  await expect(settings).toBeFocused();
  await expect(jump).toHaveCount(0);

  await page.getByRole("button", { name: "Resume", exact: true }).press("Space");
  await expect(jump).toBeFocused();
});