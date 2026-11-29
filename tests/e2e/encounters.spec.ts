import { expect, test } from "@playwright/test";
import { createPlayfieldGeometry, pointAt, projectPoint } from "../../src/game/geometry/playfield-geometry";
import { createCertifiedSchedule } from "../../src/modes/endless/rules/certified-schedule";
import { STANDARD_PROFILE } from "../../src/modes/endless/rules/profiles";

const warningCopy: Record<string, string> = {
  kiosk: "Kiosk ahead. Jump.",
  tower: "Tower ahead. Hold jump.",
  spire: "Spire ahead. Hold jump.",
  "low-aircraft": "Low aircraft ahead. Jump.",
  "mid-aircraft": "Mid aircraft ahead. Keep going.",
  "high-aircraft": "High aircraft ahead. Keep going.",
  "kiosk-high": "Kiosk and high aircraft ahead. Jump.",
};

test("reports cadence-failure termination accessibly without treating it as a pass", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=cadence-failure");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await expect(page.getByRole("button", { name: "Start run" })).toBeVisible();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.fastForward(20_000);
  await expect(page.getByRole("heading", { name: "Run ended" })).toBeVisible({ timeout: 30_000 });
  const results = page.getByRole("region", { name: "Run ended" });
  await expect(results.getByRole("alert")).toHaveText("Cadence failure: unable to schedule a safe encounter.");
  await expect(results.getByText("Run failed; cadence requirements were not met.", { exact: true })).toBeVisible();
});

test("restarts from cadence failure with a fresh active run", async ({ page }) => {
  await page.goto("/?fixture=cadence-failure");
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await page.getByRole("button", { name: "Start run" }).click();
  const heading = page.getByRole("heading", { name: "Run ended" });
  await expect(heading).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(page.locator(".run-state")).toHaveAttribute("data-state", "active", { timeout: 1000 });
  await expect(page.getByRole("button", { name: "Jump" })).toBeVisible();
});

for (const [mode, viewport, transitionMs] of [
  ["standard", { width: 390, height: 844 }, 11_000],
  ["standard", { width: 1280, height: 720 }, 11_000],
  ["simplified", { width: 390, height: 844 }, 34_000],
  ["simplified", { width: 1280, height: 720 }, 34_000],
] as const) test(`${mode} remains playable through a tier transition at ${viewport.width}px`, async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.setViewportSize(viewport);
  await page.goto(`/?fixture=cadence-transition&mode=${mode}`);
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await page.getByRole("button", { name: "Start run" }).click();
  const runState = page.locator(".run-state");
  for (let frame = 0; frame < transitionMs / 50 + 20; frame++) {
    if (await runState.getAttribute("data-tier") === "2") break;
    await page.clock.runFor(50);
  }
  await expect(runState).toHaveAttribute("data-tier", "2");
  await expect(page.getByRole("button", { name: "Jump" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Run ended" })).toHaveCount(0);
});

for (const tier of [1, 2, 3, 4, 5]) for (const viewport of [
  { width: 390, height: 844 },
  { width: 1280, height: 720 },
]) test(`first complete canvas silhouette meets the Standard tier-${tier} response lead at ${viewport.width}px`, async ({ page }) => {
  const clock = { activeMs: 0, ordinaryMs: 0, angle: 0, ordinaryAngle: 0, excludedUntil: 0, tierFloor: tier };
  const certificate = createCertifiedSchedule(STANDARD_PROFILE).admit("kiosk", 4000, clock)!.certificate;
  await page.clock.install();
  await page.setViewportSize(viewport);
  await page.goto(`/?fixture=certified-encounter&pattern=kiosk&tier=${tier}`);
  await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
  await page.getByRole("button", { name: "Start run" }).click();

  const canvas = page.locator(".playfield canvas").last();
  await canvas.evaluate((el: HTMLCanvasElement) => {
    const ctx = el.getContext("2d")!;
    const reference = document.createElement("canvas").getContext("2d")!;
    reference.fillStyle = getComputedStyle(el).getPropertyValue("--obstacle").trim();
    reference.fillRect(0, 0, 1, 1);
    const [r, g, b] = reference.getImageData(0, 0, 1, 1).data;
    const observer = new MutationObserver(() => {
      const data = ctx.getImageData(0, 0, el.width, el.height).data;
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index] === r && data[index + 1] === g && data[index + 2] === b && data[index + 3] === 255) count++;
      }
      if (count >= 20 && el.dataset.testFirstSilhouette === undefined) {
        el.dataset.testFirstSilhouette = el.dataset.activeMs;
        el.dataset.testSilhouettePixels = String(count);
      }
      el.dataset.testLatestPixels = String(count);
    });
    observer.observe(el, { attributes: true, attributeFilter: ["data-active-ms"] });
  });
  await page.clock.runFor(certificate.solids[0].visibleFromMs + 160);
  await expect(canvas).toHaveAttribute("data-test-first-silhouette", /\d/);
  const firstVisibleAt = Number(await canvas.getAttribute("data-test-first-silhouette"));
  expect(firstVisibleAt).toBeGreaterThanOrEqual(certificate.solids[0].visibleFromMs);
  expect(certificate.responseDemandMs - firstVisibleAt).toBeGreaterThanOrEqual(certificate.minimumLeadMs);
  await page.clock.runFor(160);
  expect(await canvas.getAttribute("data-test-latest-pixels")).toBe(await canvas.getAttribute("data-test-silhouette-pixels"));
});

for (const notices of [true, false]) test(`publishes simultaneous certified warnings and the opening with notices ${notices ? "on" : "off"}`, async ({ page }) => {
  await page.clock.install();
  await page.goto("/?fixture=certified-encounter&pattern=paired-warnings");
  const warnings = page.getByRole("log", { name: "Obstacle warnings" });
  const timing = page.getByRole("status", { name: "Obstacle timing" });
  await expect(page.locator("[data-certified-fixture-ready] .playfield canvas")).toBeVisible();
  if (!notices) {
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByLabel("On-screen obstacle notices").uncheck();
    await page.getByRole("button", { name: "Back", exact: true }).click();
  }
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.runFor(64);
  await page.clock.fastForward(3000);
  const entries = warnings.locator("[data-published-at]");
  await expect(entries).toHaveText([warningCopy.kiosk!, warningCopy["high-aircraft"]!]);
  await expect(entries.nth(0)).toHaveAttribute("data-published-at", "500");
  await expect(entries.nth(1)).toHaveAttribute("data-published-at", "500");
  await expect(timing).toBeEmpty();
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(notices ? 1 : 0);
  await page.clock.fastForward(3000);
  await expect(timing).toHaveText("Jump window open.");
  await expect(timing.locator("[data-published-at]")).toHaveAttribute("data-published-at", "1120");
  await expect(page.locator("[data-obstacle-notice]")).toHaveCount(notices ? 1 : 0);
  await expect(page.getByRole("button", { name: "Jump" })).toBeVisible();
});

for (const [pattern, name] of [
  ["kiosk", "Kiosk"], ["tower", "Tower"], ["spire", "Spire"], ["low-aircraft", "Low Aircraft"],
  ["mid-aircraft", "Mid Aircraft"], ["high-aircraft", "High Aircraft"], ["kiosk-high", "Kiosk and High Aircraft"],
] as const) {
  test(`renders ${name} in the certified playfield`, async ({ page }) => {
    await page.clock.install();
    await page.goto(`/?fixture=certified-encounter&pattern=${pattern}`);
    const warnings = page.getByRole("log", { name: "Obstacle warnings" });
    const timing = page.getByRole("status", { name: "Obstacle timing" });
    const canvas = page.locator("[data-certified-fixture-ready] .playfield canvas").last();
    await expect(warnings).toBeAttached();
    await expect(canvas).toBeVisible();
    await page.getByRole("button", { name: "Start run" }).click();
    await page.clock.runFor(64);
    for (let frame = 0; frame < 1000 && await warnings.locator("span").count() === 0; frame++) await page.clock.runFor(16);
    await expect(warnings).toHaveText(warningCopy[pattern]!);
    const matchingPixels = await canvas.evaluate((el) => {
      const source = el as HTMLCanvasElement;
      const reference = document.createElement("canvas").getContext("2d")!;
      reference.fillStyle = getComputedStyle(source).getPropertyValue("--obstacle").trim();
      reference.fillRect(0, 0, 1, 1);
      const [r, g, b] = reference.getImageData(0, 0, 1, 1).data;
      const data = source.getContext("2d")!.getImageData(0, 0, source.width, source.height).data;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === r && data[i + 1] === g && data[i + 2] === b && data[i + 3] === 255) count++;
      }
      return count;
    });
    expect(matchingPixels).toBeGreaterThan(5);

    if (pattern === "tower") {
      const { width, height } = (await canvas.boundingBox())!;
      const geometry = createPlayfieldGeometry({ width, height, view: "active", playerAngle: 0, radialOffset: 0 });
      const towerAngle = (STANDARD_PROFILE.speedDegreesPerMs[4]! * 4000) % 360;
      const probes = [
        projectPoint(pointAt(towerAngle, 0.92, 0), geometry.center, geometry.trackRadius),
        projectPoint(pointAt(towerAngle, 0.90, 0.023), geometry.center, geometry.trackRadius),
        projectPoint(pointAt(towerAngle, 0.952, 0.023), geometry.center, geometry.trackRadius),
      ];
      const silhouette = await canvas.evaluate((el: HTMLCanvasElement, { width, height, probes }) => {
        const ctx = el.getContext("2d")!;
        const data = ctx.getImageData(0, 0, el.width, el.height).data;
        const token = getComputedStyle(el).getPropertyValue("--obstacle").trim();
        const reference = document.createElement("canvas").getContext("2d")!;
        reference.fillStyle = token;
        reference.fillRect(0, 0, 1, 1);
        const [r, g, b] = reference.getImageData(0, 0, 1, 1).data;
        return probes.map(({ x, y }) => {
          const index = (Math.floor(y * el.height / height) * el.width + Math.floor(x * el.width / width)) * 4;
          return data[index] === r && data[index + 1] === g && data[index + 2] === b;
        });
      }, { width, height, probes });
      expect(silhouette).toEqual([true, false, true]);
    }

    if (pattern === "mid-aircraft" || pattern === "high-aircraft") {
      await page.clock.fastForward(1000);
      await expect(timing).toHaveText(pattern === "mid-aircraft"
        ? "Mid aircraft close. Keep going." : "High aircraft close. Keep going.");
      await expect(page.getByRole("button", { name: "Jump" })).toBeVisible();
    } else if (pattern === "kiosk-high") {
      await page.clock.fastForward(1000);
      await expect(timing).toHaveText("Jump window open.");
    }
  });
}

test("assists a barrier after its marker but does not delay a bird", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    localStorage.setItem("block-loop-go:settings", JSON.stringify({ version: 1, resumeAssistance: true }));
  });
  await page.clock.install();
  await page.goto("/?fixture=tier5");
  await expect(page.locator(".run-state")).toHaveAttribute("data-tier", "5");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.clock.pauseAt(new Date(Date.now() + 200));
  const score = page.locator(".current-score");
  const jump = page.getByRole("button", { name: "Jump" });
  const warning = page.getByRole("region", { name: "Block Loop Go", exact: true }).getByRole("alert");
  const visibleCue = (text: string) => page.locator("p[aria-hidden=true]").getByText(text, { exact: true });
  const pause = async () => {
    await page.getByRole("button", { name: "Pause" }).press("Enter");
    await page.getByRole("button", { name: "Resume" }).press("Enter");
    await page.clock.runFor(2000);
    await expect(jump).toBeFocused();
  };
  await page.clock.runFor(5450);
  for (let frame = 0; frame < 40 && !(await visibleCue("Timing marker now. Jump.").isVisible()); frame++) {
    await page.clock.runFor(16);
  }
  await expect(visibleCue("Timing marker now. Jump.")).toBeVisible();
  const before = await score.textContent();
  await pause();
  await expect(visibleCue("Low barrier. Tap jump.")).toBeVisible();
  await expect(warning).toHaveText("Low barrier. Tap jump.");
  await page.clock.runFor(2300);
  await expect(score).toHaveText(before!);
  await expect(visibleCue("Timing marker now. Jump.")).toHaveCount(0);
  await page.clock.runFor(480);
  await expect(visibleCue("Timing marker now. Jump.")).toBeVisible();
  await jump.press("Space");
  await page.clock.runFor(525);
  await expect(visibleCue("Bird. Stay on the track.")).toBeVisible();
  await expect(warning).toHaveText("Bird. Stay on the track.");
  const beforeBird = Number(await score.textContent());
  await pause();
  await expect(warning).toHaveText("Bird. Stay on the track.");
  await page.clock.runFor(400);
  expect(Number(await score.textContent())).toBeGreaterThan(beforeBird);
  await expect(visibleCue("Timing marker now. Jump.")).toHaveCount(0);
  for (let frame = 0; frame < 60 && !(await visibleCue("Tall barrier. Hold jump.").isVisible()); frame++) {
    await page.clock.runFor(16);
  }
  await expect(visibleCue("Tall barrier. Hold jump.")).toBeVisible();
  await expect(warning).toHaveText("Tall barrier. Hold jump.");
});

const resumeTrials = [
  ["standard", "kiosk", 240],
  ["standard", "tower", 343],
  ["standard", "low-aircraft", 251],
  ["standard", "spire", 494],
  ["standard", "kiosk-high", 240],
  ["simplified", "kiosk", 1200],
  ["simplified", "tower", 1715],
  ["simplified", "low-aircraft", 1255],
  ["simplified", "spire", 2470],
  ["standard", "kiosk", 240],
] as const;

for (const [trialIndex, [profile, pattern, holdMs]] of resumeTrials.entries()) {
  test(`resume trial ${trialIndex + 1} renews ${profile} ${pattern} safely`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      localStorage.setItem("block-loop-go:settings", JSON.stringify({
        version: 1, resumeAssistance: true, onScreenObstacleNotices: true,
      }));
    });
    await page.clock.install();
    await page.goto(`/?fixture=certified-encounter&pattern=${pattern}&profile=${profile}&tier=5`);
    await expect(page.locator("[data-certified-fixture-ready]")).toBeAttached();
    await expect(page.locator("[data-certified-fixture-ready] .playfield canvas")).toBeVisible();
    const warnings = page.getByRole("log", { name: "Obstacle warnings" }).locator("span");
    const timing = page.getByRole("status", { name: "Obstacle timing" }).locator("span");
    await page.getByRole("button", { name: "Start run" }).click();
    await page.clock.runFor(64);

    for (let frame = 0; frame < 500 && await warnings.count() === 0; frame++) await page.clock.runFor(16);
    await expect(warnings).toHaveCount(1);
    await page.clock.runFor(16);
    const earlyWarning = await warnings.first().textContent();
    const score = page.locator(".current-score");
    const preservedScore = await score.textContent();
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Resume" }).click();
    await page.clock.runFor(2000);
    await expect(warnings).toHaveCount(2);
    await expect(warnings.nth(1)).toHaveText(earlyWarning!);
    await expect(warnings.nth(1)).toHaveAttribute("data-approach-revision", "1");
    expect(Number(await score.textContent())).toBeGreaterThanOrEqual(Number(preservedScore));

    for (let frame = 0; frame < 500 && await timing.count() === 0; frame++) await page.clock.runFor(16);
    await expect(timing).toHaveCount(1);
    const warningAt = Number(await warnings.nth(1).getAttribute("data-published-at"));
    const openingAt = Number(await timing.getAttribute("data-published-at"));
    expect(openingAt - warningAt).toBeGreaterThanOrEqual(profile === "simplified" ? 1500 : 600);
    await expect(timing).toHaveText("Jump window open.");
    await page.clock.runFor(profile === "simplified" ? 250 : 32);
    await page.keyboard.down("Space");
    await page.clock.runFor(holdMs);
    await page.keyboard.up("Space");
    await page.clock.runFor(profile === "simplified" ? 10_000 : 3_000);
    await expect(page.locator(".run-state")).toHaveAttribute("data-state", "active");
  });
}

for (const airborne of [false, true]) {
  test(`bird approach while ${airborne ? "airborne" : "grounded"}`, async ({ page }) => {
    await page.clock.install();
    await page.goto("/?fixture=tier5");
    await expect(page.locator(".run-state")).toHaveAttribute("data-tier", "5");
    await page.locator(".playfield canvas").waitFor();
    await page.getByRole("button", { name: "Start run" }).click();
    await page.clock.pauseAt(new Date(Date.now() + 200));
    const jump = page.getByRole("button", { name: "Jump" });
    const score = page.locator(".current-score");
    await page.clock.runFor(5300);
    while (Number(await score.textContent()) < 107) await page.clock.runFor(16);
    await jump.press("Space");
    await page.clock.runFor(550);
    await expect(page.getByText("Bird. Stay on the track.").first()).toBeVisible();
    await expect(page.locator(".playfield canvas")).toBeVisible();
    while (Number(await score.textContent()) < 120) await page.clock.runFor(16);
    if (airborne) await jump.press("Space");
    await page.clock.runFor(440);
    if (airborne) await expect(page.getByRole("heading", { name: "Run complete" })).toBeVisible();
    else {
      await expect(jump).toBeVisible();
      await expect(page.getByText("Tall barrier. Hold jump.").first()).toBeVisible();
    }
  });
}
