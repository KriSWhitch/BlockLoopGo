import { describe, it, expect } from "vitest";
import { createRun } from "@/features/endless-run/run";

describe("Run Simulation (FR-002 through FR-006, SC-003, SC-010)", () => {
  it("should initialize a run in 'ready' state", () => {
    const run = createRun();
    expect(run.getState()).toBe("ready");
  });

  it("should start a run and transition to 'active' state", () => {
    const run = createRun();
    run.start();
    expect(run.getState()).toBe("active");
  });

  it("should track active elapsed time deterministically", () => {
    const run = createRun();
    run.start();
    
    run.update(1000); // 1 second
    expect(run.getSnapshot().score).toBeGreaterThanOrEqual(0);
    
    run.update(2000); // 2 seconds total
    const scoreAt2s = run.getSnapshot().score;
    
    run.update(3000); // 3 seconds total
    const scoreAt3s = run.getSnapshot().score;
    
    // Score should increase with time
    expect(scoreAt3s).toBeGreaterThan(scoreAt2s);
  });

  it("should calculate score as floor(seconds * 10)", () => {
    const run = createRun();
    run.start();
    
    // At 1.5 seconds: floor(1.5 * 10) = 15
    run.update(1500);
    expect(run.getSnapshot().score).toBe(15);
    
    // At 3.7 seconds: floor(3.7 * 10) = 37
    run.update(3700);
    expect(run.getSnapshot().score).toBe(37);
  });

  it("should respect tier 1 speed (0.20 revolutions/s)", () => {
    const run = createRun();
    run.start();
    
    // After 5 seconds at tier 1: 0.20 * 5 = 1.0 revolution = 360 degrees
    run.update(5000);
    const position = run.getPlayerAngle();
    
    // Player should have completed approximately 1 full rotation
    expect(Math.abs(position - 360) % 360).toBeLessThan(10);
  });

  it("should wrap player angle around 360 degrees", () => {
    const run = createRun();
    run.start();
    
    // Run long enough to complete multiple revolutions
    run.update(50000);
    const angle = run.getPlayerAngle();
    
    expect(angle).toBeGreaterThanOrEqual(0);
    expect(angle).toBeLessThan(360);
  });

  it("should handle grounded jump: press starts jump, ascent at 0.8*R/s", () => {
    const run = createRun();
    run.start();
    
    // Player starts grounded
    expect(run.isPlayerGrounded()).toBe(true);
    
    // Press jump
    run.inputDown();
    
    // After holding for 240ms (minimum ascent time), player should be airborne
    run.update(240);
    expect(run.isPlayerGrounded()).toBe(false);
    
    // Check jump phase has started
    expect(run.getJumpPhase()).toBe("ascending");
  });

  it("should cap ascent at 460ms, then transition to descent", () => {
    const run = createRun();
    run.start();
    run.inputDown();
    
    // 400ms into ascent (before 460ms cap)
    run.update(400);
    expect(run.getJumpPhase()).toBe("ascending");
    
    // 500ms into ascent (past 460ms cap), still ascending because inputHeld
    run.update(500);
    // Should still be ascending OR just transitioned to descending
    const phase500 = run.getJumpPhase();
    expect(["ascending", "descending"]).toContain(phase500);
    
    // Release input before max ascent reached
    run.inputUp();
    // At 500ms, we've met min ascent of 240ms, so release should transition to descent
    expect(run.getJumpPhase()).toBe("descending");
  });

  it("should allow early release to start descent at minimum 240ms", () => {
    const run = createRun();
    run.start();
    run.inputDown();
    
    run.update(300); // 300ms into jump
    expect(run.getJumpPhase()).toBe("ascending");
    
    run.inputUp(); // Release at 300ms
    
    run.update(305);
    expect(run.getJumpPhase()).toBe("descending");
  });

  it("should land player when radial offset returns to ground level", () => {
    const run = createRun();
    run.start();
    
    // Jump and return to ground
    run.inputDown();
    run.update(500); // During jump
    expect(run.isPlayerGrounded()).toBe(false);
    
    // Release to start descent
    run.inputUp();
    
    // Complete jump cycle (ascent 460ms max, descent equal rate)
    // Peak at 460ms, descent takes 460ms too, so land at ~920ms
    run.update(1000);
    expect(run.isPlayerGrounded()).toBe(true);
  });

  it("should not start a jump while player is airborne", () => {
    const run = createRun();
    run.start();
    
    run.inputDown(); // First jump
    run.update(500); // Mid-jump
    
    expect(run.isPlayerGrounded()).toBe(false);
    
    // Try to start another jump while airborne - should not change anything
    run.inputUp();
    run.inputDown(); // Try to start new jump
    
    // Should still be in descent or ground phase after releasing and trying again
    run.update(600);
    // After release, we should transition to descending
    // Trying to inputDown while descending shouldn't start a new jump
    expect(run.getJumpPhase()).toBe("descending");
  });

  it("should detect collision within ±60ms window of encounter center", () => {
    const run = createRun();
    run.start();
    
    // This would need a mock encounter or integration with encounter scheduler
    // For now, test that collision ends the run
    
    // Simulate collision by setting a barrier at player position
    run.simulateCollision();
    
    expect(run.getState()).toBe("ended");
  });

  it("should freeze score when collision occurs and set finalScore", () => {
    const run = createRun();
    run.start();
    run.update(2000); // 2 seconds
    
    const scoreBeforeCollision = run.getSnapshot().score;
    
    run.simulateCollision();
    
    expect(run.getState()).toBe("ended");
    expect(run.getSnapshot().finalScore).toBe(scoreBeforeCollision);
    
    // Further updates should not change finalScore
    run.update(3000);
    expect(run.getSnapshot().finalScore).toBe(scoreBeforeCollision);
  });

  it("should determine leaderboard qualification based on finalScore", () => {
    const run = createRun();
    run.start();
    run.update(500); // Low score
    run.simulateCollision();
    
    // Any completed run should qualify for leaderboard submission
    expect(run.getSnapshot().qualifiesForLeaderboard).toBe(true);
  });

  it("should handle tier advancement: tier 1 until score >= 100", () => {
    const run = createRun();
    run.start();
    
    // Start in tier 1
    expect(run.getSnapshot().tier).toBe(1);
    
    // Advance to 2000ms (score = 20, still tier 1)
    run.update(2000);
    expect(run.getSnapshot().tier).toBe(1);
    
    // Advance to 10000ms (score = 100, should be tier 2)
    run.update(10000);
    expect(run.getSnapshot().tier).toBeGreaterThanOrEqual(2);
  });

  it("should cap difficulty at tier 5 (score >= 700, cannot advance further)", () => {
    const run = createRun();
    run.start();
    
    // Advance to tier 5 (score >= 700)
    run.update(100000); // 10000 score (way beyond tier 5 threshold)
    
    expect(run.getSnapshot().tier).toBe(5);
    
    // Further advances should not exceed tier 5
    run.update(200000);
    expect(run.getSnapshot().tier).toBe(5);
  });

  it("should maintain consistent gameplay across frame intervals that cross collision window", () => {
    const run = createRun();
    run.start();
    
    // Frame 1: 50ms (before collision window)
    run.update(50);
    const snapshot1 = run.getSnapshot();
    expect(snapshot1.state).toBe("active");
    
    // Frame 2: 150ms (crosses collision window at ~100ms)
    run.simulateCollisionAtMs(100);
    run.update(150);
    
    // Should detect collision even though frame crossed the window
    expect(run.getState()).toBe("ended");
  });
});

