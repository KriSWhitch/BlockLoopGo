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
  await expect(page.getByRole("heading", { name: "Rules" })).toBeFocused();
  await expect(page.getByText("High Aircraft", { exact: true })).toBeVisible();
  await page.clock.fastForward(7000);
  await page.getByRole("button", { name: "Back to Settings" }).press("Enter");
  await expect(page.getByRole("button", { name: "Rules" })).toBeFocused();
  await page.getByRole("button", { name: "Back", exact: true }).press("Enter");
  await expect(page.locator(".pause-score")).toHaveText(score!);
});
