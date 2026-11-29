import { expect, test } from "@playwright/test";

test("keyboard focus is visible without outlining the jump perimeter", async ({ page }) => {
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).press("Enter");
  const jump = page.getByRole("button", { name: "Jump" });
  const marker = page.locator("#jump-instructions");
  await expect(jump).toBeFocused();
  await expect(jump).toHaveCSS("outline-style", "none");
  await expect(marker).toHaveCSS("outline-style", "solid");
  await jump.click();
  await expect(marker).toHaveCSS("outline-style", "none");
});

test("exposes controls, game state, score access, and separate obstacle announcements", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=kiosk");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await expect(page.locator("[data-certified-fixture-ready] .playfield canvas")).toBeVisible();
  await expect(page.getByRole("img", { name: /circular track playfield/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start run" })).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await page.clock.runFor(64);
  const warnings = page.getByRole("log", { name: "Obstacle warnings" });
  const timing = page.getByRole("status", { name: "Obstacle timing" });
  for (let frame = 0; frame < 500 && await warnings.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(page.getByRole("log", { name: "Obstacle warnings" })).toHaveText("Kiosk ahead. Jump.");
  await expect(timing).toBeEmpty();
  await expect(page.getByRole("button", { name: "Read current score" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Score", exact: true })).toHaveCount(0);
  const read = page.getByRole("button", { name: "Read current score" });
  await read.focus();
  await read.press("Space");
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await expect(page.getByText(/Current score: \d+\./)).toBeAttached();
  await expect(page.getByRole("status").filter({ hasText: "Current score" })).toBeAttached();
  await expect(page.getByRole("table", { name: "Local top ten" })).toHaveCount(0);
});

test("publishes fresh warning and timing messages on assisted Resume with working audio", async ({ page }) => {
  await page.addInitScript(() => {
    // Keep the successful-audio branch deterministic even on machines without audio output.
    localStorage.setItem("block-loop-go:settings", JSON.stringify({
      version: 1, resumeAssistance: true, onScreenObstacleNotices: false,
    }));
    Object.defineProperty(window, "AudioContext", { value: class {
      state = "running";
      currentTime = 0;
      destination = {};
      createOscillator() { return { frequency: { value: 0 }, connect: () => ({ connect() {} }), start() {}, stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }; }
      async close() {}
    } });
  });

  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=kiosk");
  const warnings = page.getByRole("log", { name: "Obstacle warnings" }).locator("span");
  const timing = page.getByRole("status", { name: "Obstacle timing" }).locator("span");
  await expect(page.locator("[data-certified-fixture-ready] .playfield canvas")).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  for (let frame = 0; frame < 500 && await warnings.count() === 0; frame++) await page.clock.runFor(16);
  await expect(warnings).toHaveText(["Kiosk ahead. Jump."]);
  await expect(timing).toHaveCount(0);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(warnings).toHaveText(["Kiosk ahead. Jump."]);
  for (let frame = 0; frame < 500 && await warnings.count() < 2; frame++) await page.clock.runFor(16);
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await expect(warnings).toHaveText(["Kiosk ahead. Jump.", "Kiosk ahead. Jump."]);
  for (let frame = 0; frame < 500 && await timing.count() === 0; frame++) await page.clock.runFor(16);
  const warningAt = Number(await warnings.nth(1).getAttribute("data-published-at"));
  const openingAt = Number(await timing.first().getAttribute("data-published-at"));
  expect(openingAt - warningAt).toBeGreaterThanOrEqual(600);
  await expect(timing).toHaveText("Jump window open.");
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(0);
});

test("announces a no-action near cue after an early notice while visual notices are off", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=mid-aircraft");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  const warnings = page.getByRole("log", { name: "Obstacle warnings" });
  const timing = page.getByRole("status", { name: "Obstacle timing" });
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByLabel("On-screen obstacle notices").uncheck();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  for (let frame = 0; frame < 500 && await warnings.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(warnings).toHaveText("Mid aircraft ahead. Keep going.");
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(0);
  for (let frame = 0; frame < 500 && await timing.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(timing).toHaveText("Mid aircraft close. Keep going.");
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(0);
  const warningAt = Number(await warnings.locator("[data-published-at]").getAttribute("data-published-at"));
  const nearAt = Number(await timing.locator("[data-published-at]").getAttribute("data-published-at"));
  expect(nearAt).toBeGreaterThan(warningAt);
  expect((await timing.textContent())!.trim().split(/\s+/)).toHaveLength(5);
});

test("keeps both names in a compound notice and uses one opening signal for a jump", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=kiosk-high");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  const warnings = page.getByRole("log", { name: "Obstacle warnings" });
  const timing = page.getByRole("status", { name: "Obstacle timing" });
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  for (let frame = 0; frame < 500 && await warnings.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(warnings).toHaveText("Kiosk and high aircraft ahead. Jump.");
  for (let frame = 0; frame < 500 && await timing.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(timing).toHaveText("Jump window open.");
  await expect(warnings).toHaveCount(1);
  for (const cue of [await warnings.textContent(), await timing.textContent()]) {
    expect(cue!.trim().split(/\s+/).length).toBeLessThanOrEqual(8);
  }
});

test("announces the timing marker when audio is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "webkitAudioContext", { value: undefined });
  });
  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=kiosk");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await expect(page.locator("[data-certified-fixture-ready] .playfield canvas")).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  const warnings = page.getByRole("log", { name: "Obstacle warnings" });
  const timing = page.getByRole("status", { name: "Obstacle timing" });
  for (let frame = 0; frame < 500 && await warnings.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(page.getByRole("log", { name: "Obstacle warnings" })).toHaveText("Kiosk ahead. Jump.");
  for (let frame = 0; frame < 500 && await timing.locator("span").count() === 0; frame++) await page.clock.runFor(16);
  await expect(timing).toHaveText("Jump window open.");
});
