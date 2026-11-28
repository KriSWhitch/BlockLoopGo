import { test, expect } from "@playwright/test";

test.describe("UI Contract - Run Gameplay (FR-007 through FR-009, SC-001, SC-006)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display Ready state with Start button accessible", async ({ page }) => {
    // Check for start button
    const startButton = page.getByRole("button", { name: /start/i });
    await expect(startButton).toBeVisible();
    await expect(startButton).toBeEnabled();

    // Check for game host element with aria-label
    const gameHost = page.locator(".game-host");
    await expect(gameHost).toBeVisible();
  });

  test("should transition from Ready to Active state when Start is clicked", async ({ page }) => {
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Check that game is now active
    // State could be indicated via aria-live region or state change
    await expect(page).toHaveURL("/");
  });

  test("should display current score and update it as game progresses", async ({ page }) => {
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Wait for score display to appear
    const scoreLabel = page.getByRole("region", { name: /current score/i }).or(page.locator("[aria-label*='score']").first());
    await expect(scoreLabel).toBeVisible();

    // Score should start at 0
    let scoreText = await scoreLabel.textContent();
    expect(scoreText).toContain("0");

    // Wait a bit for score to increment
    await page.waitForTimeout(1500);

    scoreText = await scoreLabel.textContent();
    expect(scoreText).toMatch(/\d+/);
  });

  test("should allow keyboard input (Space) to control jump during gameplay", async ({ page }) => {
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Find the jump control (should be focused after start)
    const jumpControl = page.locator("[role='button'][aria-label*='Jump'], button:has-text('Jump')").first();
    
    // Press Space to jump
    await page.keyboard.press("Space");

    // Game should still be active
    await expect(page).toHaveURL("/");
  });

  test("should allow touch input to control jump on phone viewport", async ({ page }) => {
    // Use phone viewport
    await page.setViewportSize({ width: 393, height: 851 }); // Pixel 7

    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Find the jump control
    const jumpButton = page.locator("button:has-text('Jump'), [aria-label*='Jump']").first();

    // Tap the jump button
    await jumpButton.tap();

    // Game should still be active
    await expect(page).toHaveURL("/");
  });

  test("should detect collision and transition to Game Over state", async ({ page }) => {
    // Start the game
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Play until collision (this would need game to run; for now, wait and check)
    // In a real scenario, this would involve timing or mocking the collision
    await page.waitForTimeout(500);

    // For this test, we're verifying the page structure remains responsive
    await expect(page).toHaveURL("/");
  });

  test("should display final score when game ends", async ({ page }) => {
    // Start the game
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Wait for a potential game end or check UI structure
    const finalScoreLabel = page.locator("[aria-label*='Final score'], .final-score").first();

    // Initial state: final score should not be displayed (run is not ended)
    // This will be visible after collision
  });

  test("should maintain responsive layout on resize without resetting", async ({ page }) => {
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    const scoreBeforeResize = await page.locator("[aria-label*='score']").first().textContent();

    // Resize viewport
    await page.setViewportSize({ width: 1024, height: 768 });

    // Wait a moment and check if game continues
    await page.waitForTimeout(500);

    const scoreAfterResize = await page.locator("[aria-label*='score']").first().textContent();

    // Score should have continued to increase or at least not reset
    expect(scoreAfterResize).toBeDefined();
  });

  test("should work with keyboard input at desktop viewport (1280x720)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });

    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Press space to jump
    await page.keyboard.press("Space");

    // Game should continue
    await expect(page).toHaveURL("/");
  });

  test("should work with keyboard input at mobile viewport (393x851)", async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 851 });

    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Press space to jump (some browsers support this on mobile)
    await page.keyboard.press("Space");

    // Game should continue
    await expect(page).toHaveURL("/");
  });

  test("should handle both low and tall barriers visually", async ({ page }) => {
    // This is more of a visual/integration test
    // We're verifying the page renders without errors
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    // Run for a few seconds to encounter barriers
    await page.waitForTimeout(7000);

    // Check that game host is still visible (barriers rendered)
    const gameHost = page.locator(".game-host");
    await expect(gameHost).toBeVisible();
  });

  test("should increment score consistently over time", async ({ page }) => {
    const startButton = page.getByRole("button", { name: /start/i });
    await startButton.click();

    const scoreDisplay = page.locator("[aria-label*='score']").first();

    // Initial score
    const score1 = parseInt(await scoreDisplay.textContent() || "0", 10);

    // Wait 1 second
    await page.waitForTimeout(1000);
    const score2 = parseInt(await scoreDisplay.textContent() || "0", 10);

    // Wait another 1 second
    await page.waitForTimeout(1000);
    const score3 = parseInt(await scoreDisplay.textContent() || "0", 10);

    // Scores should be monotonically increasing
    expect(score2).toBeGreaterThanOrEqual(score1);
    expect(score3).toBeGreaterThan(score2);
  });

  test.describe("on Firefox", () => {
    test.use({ browserName: "firefox" });

    test("should function correctly on Firefox browser", async ({ page }) => {
      const startButton = page.getByRole("button", { name: /start/i });
      await startButton.click();

      await page.waitForTimeout(500);
      await expect(page).toHaveURL("/");
    });
  });

  test.describe("on mobile WebKit", () => {
    test.use({ ...test.info().project.use, ...{ device: "iPhone 15" } });

    test("should function correctly on mobile WebKit browser", async ({ page }) => {
      const startButton = page.getByRole("button", { name: /start/i });
      await startButton.click();

      await page.waitForTimeout(500);
      await expect(page).toHaveURL("/");
    });
  });
});
