import { expect, test } from "@playwright/test";

test("shows active track coverage and stores the combined result after pausing", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=tier5");
  await expect(page.locator(".run-state")).toHaveAttribute("data-tier", "5");
  await expect(page.locator(".playfield canvas")).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(3230);
  const message = page.locator(".track-completion span");
  await expect(message).toHaveText("Track complete. +50 points.");
  const coverage = page.locator(".track-coverage");
  await expect(coverage).toHaveText(/Track coverage: [1-9]\d?%/);
  expect(await coverage.evaluate((element) => element.closest("[aria-live]"))).toBeNull();
  const colors = await page.locator(".playfield canvas").evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext("2d")!;
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let paint = false, neutral = false;
    for (let i = 0; i < data.length; i += 4) {
      paint ||= data[i] === 191 && data[i + 1] === 248 && data[i + 2] === 229;
      neutral ||= data[i] === 116 && data[i + 1] === 125 && data[i + 2] === 130;
      if (paint && neutral) break;
    }
    return { paint, neutral };
  });
  expect(colors).toEqual({ paint: true, neutral: true });
  const setVisibility = (state: DocumentVisibilityState) => page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
  await setVisibility("hidden");
  await expect(page.getByText("Run paused in background.")).toBeVisible();
  await expect(coverage).toHaveCount(0);
  const frozen = await page.locator(".pause-score strong").textContent();
  await page.clock.runFor(250);
  await expect(page.locator(".pause-score strong")).toHaveText(frozen!);
  await setVisibility("visible");
  await page.clock.runFor(250);
  await expect(coverage).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  const pause = async () => {
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await page.clock.runFor(250);
    await expect(coverage).toHaveCount(0);
    await page.getByRole("button", { name: "Resume" }).click();
    await page.clock.runFor(2020);
  };
  await pause();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.runFor(3000);
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeVisible();
  await expect(page.getByText("Final score: 109", { exact: true })).toBeVisible();
  await page.getByRole("textbox").fill("Runner");
  await page.getByRole("button", { name: /save/i }).click();
  await expect(page.getByRole("table", { name: "Local top ten" })).toContainText("109");
});
