import { expect, test, type Page } from "@playwright/test";
import { BALL_RADIUS, createPlayfieldGeometry } from "../../src/modes/endless/rules/legacy-obstacle-geometry";

async function renderedMotion(page: Page) {
  const canvas = page.locator(".playfield canvas");
  const rect = (await canvas.boundingBox())!;
  const { center, trackRadius } = createPlayfieldGeometry({
    ...rect, view: "active", playerAngle: 0, radialOffset: 0,
  });
  return canvas.evaluate((el, { center, trackRadius, ballRadius }) => {
    const canvas = el as HTMLCanvasElement;
    const { width, height } = canvas.getBoundingClientRect();
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0, x = 0, y = 0;
    const inward: { x: number; y: number }[] = [];
    for (let i = 0; i < data.length; i += 4) {
      const px = (i / 4 % canvas.width + 0.5) * width / canvas.width;
      const py = (Math.floor(i / 4 / canvas.width) + 0.5) * height / canvas.height;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (r === 255 && g === 118 && b === 94) {
        count++; x += px; y += py;
      } else if (r > 45 && r > g + 15 && g > b && r < 175) {
        if (Math.hypot(px - center.x, py - center.y) < trackRadius * 0.91) inward.push({ x: px, y: py });
      }
    }
    const playerX = x / count;
    const playerY = y / count;
    return { offset: count ? 1 - Math.hypot(playerX - center.x, playerY - center.y) / trackRadius : -1,
      angle: Math.atan2(playerY - center.y, playerX - center.x),
      inwardTrail: inward.filter(({ x, y }) => Math.hypot(x - playerX, y - playerY) > ballRadius + 1.5).length };
  }, { center, trackRadius, ballRadius: trackRadius * BALL_RADIUS });
}

async function expectOffset(page: Page, min: number, max: number) {
  const { offset } = await renderedMotion(page);
  expect(offset).toBeGreaterThanOrEqual(min);
  expect(offset).toBeLessThanOrEqual(max);
}

async function renderedMark(page: Page) {
  return page.locator(".playfield canvas").last().evaluate((el: HTMLCanvasElement) => {
    const { width, height } = el;
    const { data } = el.getContext("2d")!.getImageData(0, 0, width, height);
    const matches = (i: number, r: number, g: number, b: number) =>
      data[i * 4] === r && data[i * 4 + 1] === g && data[i * 4 + 2] === b;
    let left = width, right = 0, top = height, bottom = 0;
    for (let i = 0; i < width * height; i++) {
      if (!matches(i, 255, 118, 94)) continue;
      const x = i % width, y = Math.floor(i / width);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (left >= right || top >= bottom) throw new Error("Could not locate the ball");
    const x = (left + right) / 2, y = (top + bottom) / 2, radius = (right - left) / 2;
    let dx = 0, dy = 0, weight = 0;
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const distance = Math.hypot(col - x, row - y);
        if (distance > radius * 0.78) continue;
        const coverage = 255 - data[(row * width + col) * 4];
        dx += (col - x) * coverage; dy += (row - y) * coverage; weight += coverage;
      }
    }
    if (!weight) throw new Error("Could not locate the rolling mark");
    return Math.atan2(dy, dx);
  });
}

function angularChange(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

test("the rendered mark rolls farther at the faster steady speed", async ({ page }) => {
  const increments: number[] = [];
  await page.clock.install();
  for (const tier of [1, 5]) {
    await page.goto(tier === 1 ? "/" : "/?fixture=certified-encounter&pattern=kiosk");
    await expect(page.locator(tier === 1 ? ".playfield canvas" : "[data-certified-fixture-ready] .playfield canvas").last()).toBeVisible();
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
    await page.getByRole("button", { name: "Start run" }).press("Enter");
    await page.clock.runFor(64);
    let from = await renderedMark(page);
    let turn = 0;
    for (let frame = 0; frame < 3; frame++) {
      await page.clock.runFor(32);
      const to = await renderedMark(page);
      turn += angularChange(from, to);
      from = to;
    }
    increments.push(turn);
    await page.getByRole("button", { name: "Pause" }).press("Enter");
    await page.clock.runFor(64);
    const paused = await renderedMark(page);
    await page.clock.runFor(250);
    expect(await renderedMark(page)).toBe(paused);
    await page.clock.resume();
  }
  expect(increments[0]).toBeGreaterThan(0.7);
  expect(increments[1]).toBeGreaterThan(increments[0] + 0.35);
});

async function start(page: Page) {
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  return page.getByRole("button", { name: "Jump" });
}

test("rotating mid-jump preserves the trajectory", async ({ context }) => {
  const traces: number[][] = [];
  for (const rotate of [false, true]) {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install();
    const jump = await start(page);
    await page.clock.pauseAt(new Date(Date.now() + 200));
    await jump.dispatchEvent("keydown", { code: "Space" });
    await jump.dispatchEvent("keyup", { code: "Space" });
    await page.clock.runFor(110);
    const ascent = (await renderedMotion(page)).offset;
    if (rotate) {
      await page.setViewportSize({ width: 844, height: 390 });
      await expect.poll(() => page.locator(".playfield canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBe(820);
    }
    await page.clock.runFor(125);
    const apex = (await renderedMotion(page)).offset;
    await page.clock.runFor(235);
    traces.push([ascent, apex, (await renderedMotion(page)).offset]);
    await page.close();
  }
  expect(traces[0][1]).toBeGreaterThan(0.13);
  traces[0].forEach((value, index) => expect(Math.abs(value - traces[1][index])).toBeLessThan(0.045));
});

for (const reducedMotion of [false, true]) {
  test(`renders the tap trajectory with Reduced Motion ${reducedMotion ? "on" : "off"}`, async ({ page }) => {
    await page.clock.install();
    await page.addInitScript((value) => localStorage.setItem("block-loop-go:settings",
      JSON.stringify({ version: 1, reducedMotion: value })), reducedMotion);
    await start(page);
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
    await expectOffset(page, -0.02, 0.02);
    if (reducedMotion) expect(Math.abs(await renderedMark(page))).toBeLessThan(0.35);
    await page.keyboard.press("Space");
    await page.clock.runFor(125);
    await expectOffset(page, 0.06, 0.15);
    await page.clock.runFor(115);
    await expectOffset(page, 0.13, 0.21);
    const apex = await renderedMotion(page);
    if (reducedMotion) {
      expect(apex.inwardTrail).toBe(0);
      expect(Math.abs(await renderedMark(page))).toBeLessThan(0.35);
    }
    else expect(apex.inwardTrail).toBeGreaterThan(3);
    await page.getByRole("button", { name: "Pause" }).press("Enter");
    await page.clock.runFor(250);
    expect(await renderedMotion(page)).toEqual(apex);
    await page.getByRole("button", { name: "Resume" }).press("Enter");
    await page.clock.runFor(2000);
    await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
    await page.clock.runFor(135);
    await expectOffset(page, 0.045, 0.12);
    if (!reducedMotion) expect((await renderedMotion(page)).inwardTrail).toBeGreaterThan(0);
    await page.clock.runFor(175);
    await expectOffset(page, -0.02, 0.02);
    await page.getByRole("button", { name: "Pause" }).press("Enter");
    const paused = await renderedMotion(page);
    await page.clock.runFor(250);
    expect(await renderedMotion(page)).toEqual(paused);
    await page.getByRole("button", { name: "Resume" }).press("Enter");
    await page.clock.runFor(2150);
    await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
    const results = page.getByRole("heading", { name: "Run complete" });
    for (let i = 0; i < 8 && !(await results.isVisible()); i++) await page.clock.runFor(1000);
    await expect(results).toBeVisible();
    await expect(page.getByText("Final score: 69", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Restart" }).press("Enter");
    await page.clock.runFor(64);
    await expectOffset(page, -0.02, 0.02);
    const restarted = await renderedMotion(page);
    expect(restarted.inwardTrail).toBe(0);
    expect(Math.abs(restarted.angle)).toBeLessThan(0.13);
    expect(Math.abs(angularChange(reducedMotion ? 0 : restarted.angle / BALL_RADIUS, await renderedMark(page)))).toBeLessThan(0.4);
  });
}

test("mouse release and loss of capture shorten the jump without a competing Space release", async ({ page }, testInfo) => {
  test.skip(testInfo.project.use.isMobile === true, "Mouse capture runs in the desktop projects.");
  await page.clock.install();
  const jump = await start(page);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
  await jump.evaluate((element: HTMLButtonElement) => element.addEventListener("pointerdown", (event) => {
    element.dataset.pointerId = String(event.pointerId);
  }));
  const { x, y, width, height } = (await jump.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  for (const release of ["up", "pointercancel", "lostpointercapture", "hold"]) {
    await page.mouse.down();
    await page.clock.runFor(128);
    await expectOffset(page, 0.065, 0.15);
    if (release === "hold") await page.keyboard.press("Space");
    else if (release === "up") await page.mouse.up();
    else {
      const pointerId = Number(await jump.getAttribute("data-pointer-id"));
      await jump.dispatchEvent(release, { pointerId, pointerType: "mouse", isPrimary: true });
    }
    await page.clock.runFor(300);
    if (release === "hold") await expectOffset(page, 0.29, 0.39);
    else await expectOffset(page, -0.02, 0.11);
    if (release !== "up") await page.mouse.up();
    await page.clock.runFor(600);
    await expectOffset(page, -0.02, 0.02);
  }
  await page.keyboard.down("Space");
  await page.clock.runFor(128);
  await page.getByRole("button", { name: "Pause" }).press("Enter");
  await page.keyboard.up("Space");
  const resume = page.getByRole("button", { name: "Resume" });
  await resume.focus();
  await resume.press("Space");
  await page.clock.runFor(2450);
  await expect(jump).toBeFocused();
  await expectOffset(page, -0.02, 0.02);
  const read = page.getByRole("button", { name: "Read current score" });
  await read.focus();
  await read.press("Space");
  await page.clock.runFor(140);
  await expectOffset(page, -0.02, 0.02);
});

test("a mobile tap starts and releases a short jump", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, "Touch path uses mobile emulation.");
  await page.clock.install();
  const jump = await start(page);
  await jump.tap();
  let apex = 0;
  for (let frame = 0; frame < 16; frame++) {
    await page.clock.runFor(16);
    apex = Math.max(apex, (await renderedMotion(page)).offset);
  }
  expect(apex).toBeGreaterThanOrEqual(0.14);
  expect(apex).toBeLessThanOrEqual(0.21);
  await page.clock.runFor(260);
  await expectOffset(page, -0.02, 0.02);
});

test("small landscape playfield clears on a timed jump and ends on the next grounded contact", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.install();
  await start(page);
  const score = page.locator(".current-score");
  await page.clock.runFor(5250);
  for (let i = 0; i < 85 && Number(await score.textContent()) < 67; i++) await page.clock.runFor(16);
  await expect(score).toHaveText("67");
  await page.keyboard.press("Space");
  await page.clock.runFor(600);
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await expectOffset(page, -0.02, 0.02);
  await page.clock.runFor(6200);
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeVisible();
});
