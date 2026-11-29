import { expect, test, type Page } from "@playwright/test";
import { createPlayfieldGeometry } from "../../src/modes/endless/rules/legacy-obstacle-geometry";

async function expectClearRing(page: Page, view: "ready" | "active") {
  const field = (await page.locator(".playfield canvas").boundingBox())!;
  const geometry = createPlayfieldGeometry({ width: field.width, height: field.height, view, playerAngle: 0, radialOffset: 0 });
  const outer = Math.max(geometry.trackRadius + 1.5, geometry.trackRadius * Math.hypot(1.04, 0.03));
  const x = field.x + geometry.center.x;
  const y = field.y + geometry.center.y;
  const overlays = await page.locator("header, .ready-controls, .active-hud").evaluateAll((nodes) =>
    nodes.map((node) => { const { left, top, right, bottom } = node.getBoundingClientRect(); return { label: node.className, left, top, right, bottom }; }));
  for (const rect of overlays) {
    const nearestX = Math.max(rect.left, Math.min(x, rect.right));
    const nearestY = Math.max(rect.top, Math.min(y, rect.bottom));
    expect(Math.hypot(nearestX - x, nearestY - y), `${view} ${field.width}x${field.height}: ${rect.label}`).toBeGreaterThan(outer);
  }
}

test("starts, scores, jumps, and shows accessible state", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".run-state")).toHaveText("Ready");
  await expect(page.getByRole("button", { name: "Jump" })).toHaveCount(0);
  await page.getByRole("button", { name: "Start run" }).click();
  const jump = page.getByRole("button", { name: "Jump" });
  await expect(jump).toBeFocused();
  await expect(jump).toHaveText("");
  expect((await jump.boundingBox())!.width).toBeGreaterThan(300);
  await page.keyboard.down("Space");
  await page.waitForTimeout(300);
  await page.keyboard.up("Space");
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await page.waitForTimeout(300);
  await expect(page.getByRole("button", { name: "Read current score" })).toBeVisible();
});

test("releases pointer ownership on cancellation and keeps the playfield usable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  const jump = page.getByRole("button", { name: "Jump" });
  const bounds = (await jump.boundingBox())!;
  await page.mouse.move(bounds.width / 2, bounds.height / 2);
  await page.mouse.down();
  await jump.dispatchEvent("pointercancel", { pointerId: 1, pointerType: "mouse", isPrimary: true });
  await page.mouse.up();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toHaveCount(0);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(jump).toBeFocused();
});

test("supports touch-oriented responsive layout without changing control names", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, "Touch events are covered by mobile browser projects.");
  await page.setViewportSize({ width: 393, height: 851 });
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).tap();
  const jump = page.getByRole("button", { name: "Jump" });
  await expect(jump).toBeVisible();
  await jump.tap();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await expect(page.locator(".playfield canvas")).toBeVisible();
});

test("keeps the active score and playfield across viewport resize", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await page.waitForTimeout(350);
  const before = Number(await page.locator(".current-score").textContent());
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(350);
  const after = Number(await page.locator(".current-score").textContent());
  expect(after).toBeGreaterThanOrEqual(before);
  await expect(page.locator(".playfield canvas")).toBeVisible();
  await expectClearRing(page, "ready");
});

test("keeps the ring, score and essential controls inside each required viewport", async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Start run" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Settings" })).toBeVisible();
    await expect(page.locator(".playfield canvas")).toBeVisible();
    const readyLayout = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      controls: [...document.querySelectorAll("button:not(.sr-only)")].map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
      }),
    }));
    expect(readyLayout.scrollHeight).toBeLessThanOrEqual(readyLayout.innerHeight + 1);
    expect(readyLayout.controls.every((rect) =>
      rect.top >= 0 && rect.bottom <= viewport.height && rect.left >= 0 && rect.right <= viewport.width,
    )).toBe(true);

    await page.getByRole("button", { name: "Start run" }).click();
    await expect(page.getByRole("button", { name: "Jump" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Read current score" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await expectClearRing(page, "active");
    const activeLayout = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      controls: [...document.querySelectorAll("button:not(.sr-only)")].map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
      }),
    }));
    expect(activeLayout.scrollHeight).toBeLessThanOrEqual(activeLayout.innerHeight + 1);
    expect(activeLayout.controls.every((rect) =>
      rect.top >= 0 && rect.bottom <= viewport.height && rect.left >= 0 && rect.right <= viewport.width,
    )).toBe(true);
  }
});
