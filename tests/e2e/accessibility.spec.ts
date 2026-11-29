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
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await expect(page.getByRole("img", { name: /circular track playfield/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start run" })).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await page.clock.runFor(64);
  await page.clock.fastForward(6500);
  await expect(page.getByRole("log", { name: "Obstacle warnings" })).toHaveText("Kiosk");
  await expect(page.getByRole("status", { name: "Obstacle timing" })).toBeEmpty();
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
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Resume Assistance", { exact: true }).click();
  await page.getByLabel("On-screen obstacle notices").uncheck();
  await page.getByRole("button", { name: "Back" }).click();
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  await page.clock.fastForward(2500);
  await page.clock.fastForward(2500);
  await expect(warnings).toHaveText(["Kiosk"]);
  await expect(timing).toHaveAttribute("data-published-at", "1220");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(warnings).toHaveText(["Kiosk"]);
  await page.clock.runFor(2100);
  await expect(page.getByRole("button", { name: "Jump" })).toBeFocused();
  await expect(warnings).toHaveText(["Kiosk", "Kiosk"]);
  await page.clock.fastForward(1200);
  await expect(timing).toHaveText("Timing marker now");
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(0);
});

test("announces the timing marker when audio is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "webkitAudioContext", { value: undefined });
  });
  await page.clock.install();
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100);
  await page.clock.fastForward(6500);
  await expect(page.getByRole("log", { name: "Obstacle warnings" })).toHaveText("Kiosk");
  await page.clock.fastForward(500);
  await expect(page.getByRole("status", { name: "Obstacle timing" })).toHaveText("Timing marker now");
});
