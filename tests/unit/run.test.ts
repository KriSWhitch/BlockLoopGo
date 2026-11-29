import { describe, it, expect } from "vitest";
import { createRun } from "@/modes/endless/run/run";
import { getTier, getTierConfig } from "@/modes/endless/rules/encounters";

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
    expect(Math.min(position, 360 - position)).toBeLessThan(10);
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

  it("caps a held ascent at 508ms, then transitions to descent", () => {
    const run = createRun();
    run.start();
    run.inputDown();
    
    run.update(507);
    expect(run.getJumpPhase()).toBe("ascending");
    run.update(508);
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

  it.each([1, 5])("finds the same visible collision under different frame partitions at tier %s", (tier) => {
    function replay(step: number) {
      const run = createRun({ initialTier: tier });
      run.start();
      run.update(5000);
      expect(run.getVisibleObstacle()?.trackAngle).toBeCloseTo((6000 * getTierConfig(tier).turnsPerSecond * 360 / 1000) % 360);
      for (let at = 5000 + step; at < 6100; at += step) run.update(at);
      run.update(6100);
      expect(run.getState()).toBe("ended");
      expect(run.getVisibleObstacle()).not.toBeNull();
      return run.getSnapshot();
    }
    const { trackCoverage: fineCoverage, ...fine } = replay(0.137);
    const { trackCoverage: coarseCoverage, ...coarse } = replay(200);
    expect(fine).toEqual(coarse);
    expect(fineCoverage).toBeCloseTo(coarseCoverage, 12);
  });

  it("retires the passed shape without removing later visible encounters", () => {
    const run = createRun({ initialTier: 5 });
    run.start();
    run.update(5760);
    run.inputDown();
    run.inputUp();
    run.update(6150);
    expect(run.getVisibleObstacles().some((obstacle) => obstacle.centerAtActiveMs === 6000)).toBe(false);
    expect(run.getNextEncounter()?.patternId).toBe("bird");
  });

  it("clears the next bird at tier five while grounded", () => {
    const run = createRun({ initialTier: 5 });
    run.start();
    run.update(5760);
    run.inputDown();
    run.inputUp();
    run.update(6240);
    expect(run.isPlayerGrounded()).toBe(true);
    expect(run.getNextEncounter()?.patternId).toBe("bird");
    run.update(7400);
    expect(run.isPlayerGrounded()).toBe(true);
    expect(run.getState()).toBe("active");
  });

  it("clears the low barrier at its inclusive clearance threshold across frame steps", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    run.inputDown();
    run.update(5900);
    run.inputUp();
    run.update(6150);
    expect(run.getState()).toBe("active");
    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(12000);
  });

  it("clears the tall barrier with the recommended maximum hold", () => {
    const run = createRun({ initialTier: 2 });
    run.start();
    run.update(5660);
    run.inputDown();
    run.update(5900);
    run.inputUp();
    run.update(6060);
    expect(run.getState()).toBe("active");

    run.update(8000);
    const tall = run.getNextEncounter()!;
    expect(tall.patternId).toBe("tall-barrier");
    run.update(tall.centerAtActiveMs - 510);
    run.inputDown();
    run.update(tall.centerAtActiveMs + 160);

    expect(run.getState()).toBe("active");
    expect(run.getNextEncounter()?.patternId).toBe("bird");
  });

  it("ends the run when an insufficient or late jump cannot clear the low barrier", () => {
    const insufficient = createRun();
    insufficient.start();
    insufficient.update(5990);
    expect(insufficient.getState()).toBe("ended");

    const late = createRun();
    late.start();
    late.update(5985);
    late.inputDown();
    late.update(6060);
    expect(late.getState()).toBe("ended");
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
    expect(run.getSnapshot().scoreSubmission).toEqual({ score: 5, submitted: false });
  });

  it("selects the bounded tier from score without raising the cap", () => {
    expect(getTier(99)).toBe(1);
    expect(getTier(100)).toBe(2);
    expect(getTier(700)).toBe(5);
    expect(getTier(100000)).toBe(5);
  });

  it("keeps a scheduled encounter unchanged across a threshold and applies the new tier afterward", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    run.inputDown();
    run.update(5900);
    run.inputUp();
    run.update(6150);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(12000);
    run.update(10000);
    expect(run.getSnapshot().survivalPoints).toBe(100);
    expect(run.getSnapshot().tier).toBe(1);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(12000);
    run.update(11660);
    run.inputDown();
    run.update(11900);
    run.inputUp();
    run.update(12160);
    expect(run.getSnapshot().tier).toBe(2);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBeGreaterThan(12160);
    expect(run.getNextEncounter()?.patternId).toBe("bird");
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
