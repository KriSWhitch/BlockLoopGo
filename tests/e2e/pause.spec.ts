import { expect, test } from "@playwright/test";
import { REFERENCE_VIEWPORTS } from "../fixtures/playfield";

for (const viewport of REFERENCE_VIEWPORTS) {
  test(`Pause isolates its content at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.locator(".playfield canvas").waitFor();
    await page.clock.install();
    await page.getByRole("button", { name: "Start run" }).click();
    const coverage = page.locator(".track-coverage");
    await expect(coverage).not.toHaveText("Track coverage: 0%");
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    const progress = await coverage.textContent();
    await page.getByRole("button", { name: "Pause" }).press("Enter");
    const panel = page.getByRole("region", { name: "Paused" });
    await expect(page.getByText(/Track coverage/)).toHaveCount(0);
    const spacing = await panel.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const groups = Array.from(element.children, (child) => child.getBoundingClientRect());
      return [
        groups[0].top - bounds.top,
        bounds.bottom - groups.at(-1)!.bottom,
        ...groups.slice(1).map((group, index) => group.top - groups[index].bottom),
      ];
    });
    expect(Math.min(...spacing.slice(0, 2))).toBeGreaterThanOrEqual(16);
    expect(Math.min(...spacing.slice(2))).toBeGreaterThanOrEqual(8);
    await panel.getByRole("button", { name: "Settings" }).press("Enter");
    await page.getByRole("button", { name: "Back" }).press("Enter");
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "Resume" }).press("Enter");
    await page.clock.fastForward(3000);
    await expect(coverage).toHaveText(progress!);
  });
}

test("manual pause freezes score, resume is explicit, and restart needs no reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await page.waitForTimeout(350);
  const pause = page.getByRole("button", { name: "Pause" });
  const bounds = (await pause.boundingBox())!;
  expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(44 - 0.00001);
  await expect(pause.locator("svg")).toHaveAttribute("aria-hidden", "true");
  await pause.focus();
  await pause.press("Space");
  await expect(page.getByRole("heading", { name: "Paused" })).toBeFocused();
  const score = await page.locator(".pause-score strong").textContent();
  await page.waitForTimeout(350);
  await expect(page.locator(".pause-score strong")).toHaveText(score ?? "");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByText(/Resuming in/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused({ timeout: 5000 });
});

test("settings is a separate view and returns to the paused attempt", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Settings" })).toBeFocused();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  const score = await page.locator(".pause-score strong").textContent();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Resume" })).toHaveCount(0);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Settings" })).toBeFocused();
  await expect(page.locator(".pause-score strong")).toHaveText(score ?? "");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();

  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused({ timeout: 5000 });
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: "Settings" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
});

test("a hidden active page pauses without automatically resuming when visible", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText("Run paused in background.")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
});

test("backgrounding during the resume countdown cancels it and leaves the attempt paused", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByText(/Resuming in/)).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("button", { name: "Resume" })).toBeEnabled();
  await expect(page.getByText(/Resuming in/)).toHaveCount(0);
  await page.waitForTimeout(2200);
  await expect(page.getByRole("button", { name: "Resume" })).toBeEnabled();
});
