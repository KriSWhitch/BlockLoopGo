import { expect, test } from "@playwright/test";

test("Rules returns keyboard focus to Settings without advancing a paused attempt", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(400);
  await page.getByRole("button", { name: "Pause" }).click();
  const score = await page.locator(".pause-score").textContent();
  await page.getByRole("button", { name: "Settings" }).press("Enter");
  await page.getByRole("button", { name: "Rules" }).press("Enter");
  await page.setViewportSize({ width: 390, height: 667 });
  await expect(page.getByRole("heading", { name: "How to play" })).toBeFocused();
  await expect(page.getByText(/Jump with Space, click, or tap/)).toBeVisible();
  await expect(page.getByText(/Complete a painted lap to score points/)).toBeVisible();
  await expect(page.getByText(/accessibility options like pace, contrast, theme, and reduced motion/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Obstacle guide" })).toHaveCount(0);
  const rulesMain = page.locator("main").filter({ has: page.getByRole("heading", { name: "How to play" }) });
  expect(await rulesMain.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
  await page.clock.fastForward(7000);
  await page.getByRole("button", { name: "Back to Settings" }).press("Enter");
  await expect(page.getByRole("button", { name: "Rules" })).toBeFocused();
  await page.getByRole("button", { name: "Back", exact: true }).press("Enter");
  await expect(page.locator(".pause-score")).toHaveText(score!);
});
