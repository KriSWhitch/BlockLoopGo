import { expect, test } from "@playwright/test";

test("changing the next difficulty while paused does not change the completed attempt's board", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Difficulty").selectOption("simplified");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.reload();
  await expect(page.getByText("Next attempt: Simplified")).toBeVisible();
  await page.locator(".playfield canvas").waitFor();
  await page.getByRole("button", { name: "Start run" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Difficulty").selectOption("standard");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.runFor(2100);
  for (let i = 0; i < 3; i++) await page.clock.fastForward(7000);
  await expect(page.getByText("Simplified attempt", { exact: true })).toBeVisible();
  await page.getByLabel("Your name").fill("Simplified player");
  await page.getByRole("button", { name: "Save score" }).click();
  const boards = await page.evaluate(() => [localStorage.getItem("block-loop-go:leaderboard"),
    JSON.parse(localStorage.getItem("block-loop-go:leaderboard:simplified")!)]);
  expect(boards[0]).toBeNull();
  expect(boards[1].records[0].name).toBe("Simplified player");
});

test("accepts a named result and persists the semantic leaderboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeFocused({ timeout: 9000 });
  await page.getByLabel("Your name").fill("Player One");
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.getByRole("region", { name: "Run complete" }).getByRole("status")).toContainText(/Record saved at rank 1/);
  await expect(page.getByRole("row", { name: /1 Player One/ })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeFocused({ timeout: 9000 });
  await expect(page.getByRole("row", { name: /1 Player One/ })).toBeVisible();
});

test("storage write failure does not block starting a run", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    original.call(localStorage, "block-loop-go:leaderboard", JSON.stringify({
      version: 1,
      records: [{ name: "Saved Player", score: 10 }],
    }));
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("block-loop-go:storage-check:")) throw new DOMException("blocked", "QuotaExceededError");
      original.call(this, key, value);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await expect(page.getByText(/may not persist/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeFocused({ timeout: 9000 });
  await expect(page.getByRole("row", { name: /1 Saved Player 10/ })).toBeVisible();
});

test("restart discards an unfinished score form without reloading", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start run" }).click();
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeFocused({ timeout: 9000 });
  await page.getByLabel("Your name").fill("Unsaved");
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(page.locator(".run-state")).toHaveText("Run active");
  await expect(page.locator(".current-score")).toHaveText("0");
  await expect(page.getByRole("table").getByText("Unsaved")).toHaveCount(0);
});
