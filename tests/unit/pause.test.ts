import { describe, expect, it } from "vitest";
import { createRun } from "@/modes/endless/run/run";

describe("pause, resume and restart", () => {
  it("freezes active time and score while paused and rebases on resume", () => {
    const run = createRun();
    run.start();
    run.update(500);
    run.pause("manual");
    const paused = run.getSnapshot();
    run.update(5000);
    expect(run.getSnapshot()).toEqual(paused);
    run.resume();
    run.update(0);
    run.update(500);
    expect(run.getSnapshot().score).toBe(10);
    expect(run.getSnapshot().activeElapsedMs).toBe(1000);
  });

  it("cancels a held input and preserves the same run across pause", () => {
    const run = createRun();
    run.start();
    run.inputDown();
    run.update(300);
    run.pause("manual");
    expect(run.getSnapshot().pauseReason).toBe("manual");
    run.update(2000);
    run.resume();
    expect(run.getJumpPhase()).toBe("descending");
    run.update(300);
    expect(run.isPlayerGrounded()).toBe(true);
  });

  it("starts a fresh run on restart after game over", () => {
    const run = createRun();
    run.start();
    run.update(500);
    run.simulateCollision();
    expect(run.getState()).toBe("ended");
    run.restart();
    expect(run.getState()).toBe("active");
    expect(run.getSnapshot().score).toBe(0);
    expect(run.getSnapshot().finalScore).toBeNull();
  });

  it("requires explicit resume after a hidden pause", () => {
    const run = createRun();
    run.start();
    run.update(500);
    run.pause("hidden");
    run.update(5000);
    expect(run.getState()).toBe("paused");
    expect(run.getSnapshot().pauseReason).toBe("hidden");
  });

  it("discards provisional Resume Assistance timing when the countdown is cancelled", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    const original = run.getNextEncounter();
    run.pause("manual");
    run.prepareResume(true);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(original?.centerAtActiveMs);

    run.pause("hidden");
    run.resume(false);
    run.update(0);

    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(original?.centerAtActiveMs);
    expect(run.getSnapshot().activeElapsedMs).toBe(5660);
  });

  it("commits provisional assistance only after a successful resume", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    const original = run.getNextEncounter();
    run.pause("manual");
    run.prepareResume(true);

    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(original?.centerAtActiveMs);
    const scoreBeforeResume = run.getSnapshot().score;
    run.resume();
    run.update(0);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBeGreaterThan(original?.centerAtActiveMs ?? 0);

    run.update(1000);
    expect(run.getSnapshot().score).toBe(scoreBeforeResume);
  });

  it("does not retime an encounter when Resume Assistance is disabled", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    const original = run.getNextEncounter();
    run.pause("manual");
    run.prepareResume(false);
    run.resume();

    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(original?.centerAtActiveMs);
  });
});
