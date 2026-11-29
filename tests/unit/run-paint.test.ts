import { expect, it, vi } from "vitest";
import * as contact from "@/game/collision/continuous-contact";
import * as encounters from "@/modes/endless/rules/encounters";
import type { GameEvent } from "@/modes/endless/types/endless";
import { createRun } from "@/modes/endless/run/run";

it.each([[1, 5000], [2, 1000 / 0.23], [3, 1000 / 0.26], [4, 1000 / 0.29], [5, 3125]])(
  "awards a full grounded lap at tier %s and records the combined total",
  (tier, lap) => {
    const run = createRun({ initialTier: tier });
    run.start();
    run.update(lap + 1);
    expect(run.getSnapshot().bonusPoints).toBe(10 * tier);
    expect(run.getSnapshot().score).toBe(Math.floor((lap + 1) / 100) + 10 * tier);
    run.update(6100);
    expect(run.getSnapshot().scoreSubmission?.score).toBe(run.getSnapshot().finalScore);
    expect(run.getSnapshot().bonusPoints).toBe(10 * tier);
    run.restart();
    expect(run.getSnapshot().score).toBe(0);
    expect(run.getPaintIntervals()).toEqual([]);
  },
);

it("survives ordinary progression from tier one and then earns two cycles at the cap", () => {
  const run = createRun();
  const completions: number[] = [];
  run.subscribe((event) => {
    if (event.type === "track-completed") completions.push(event.points);
  });
  run.start();
  expect(run.getSnapshot().tier).toBe(1);
  let afterSecondBonus: number | undefined;
  for (let i = 0; i < 110; i++) {
    const encounter = run.getNextEncounter()!;
    const hold = encounter.patternId === "tall-barrier";
    if (encounter.patternId !== "bird") {
      run.update(encounter.centerAtActiveMs - (hold ? 480 : 240));
      run.inputDown();
      if (!hold) run.inputUp();
    }
    run.update(encounter.centerAtActiveMs + 150);
    run.inputUp();
    expect(run.getState()).toBe("active");
    const now = run.getSnapshot().activeElapsedMs;
    if (completions.filter((points) => points === 50).length >= 2) {
      afterSecondBonus ??= now;
      if (now >= afterSecondBonus + 3 * 3125) break;
    }
  }
  expect(run.getSnapshot().tier).toBe(5);
  expect(run.getSnapshot().survivalPoints).toBeGreaterThan(700);
  expect(completions.filter((points) => points === 50).length).toBeGreaterThanOrEqual(2);
  expect(run.getSnapshot().activeElapsedMs - afterSecondBonus!).toBeGreaterThanOrEqual(3 * 3125);
});

it("ignores paused time and explicitly excluded assisted travel", () => {
  const run = createRun();
  run.start();
  run.update(5660);
  const before = run.getPaintIntervals();
  run.pause("manual");
  run.update(9999);
  expect(run.getPaintIntervals()).toEqual(before);
  run.resume(true);
  run.update(2750);
  expect(run.getPaintIntervals()).toEqual(before);
  run.update(2800);
  expect(run.getPaintIntervals()).not.toEqual(before);
});

it.each([
  ["before", 0.002, 0.008, true],
  ["lower endpoint", 0, 0.006, false],
  ["within", -0.003, 0.003, false],
  ["between different possible bounds", -0.002, 0.005, false],
  ["upper endpoint", -0.006, 0, false],
  ["after", -0.008, -0.002, false],
] as const)("adjudicates a lap %s the contact bracket across updates", (_, lowerDelta, upperDelta, earnsBonus) => {
  const secondLap = 720 / (0.23 * 360 / 1000);
  const lowerMs = secondLap + lowerDelta;
  const upperMs = secondLap + upperDelta;
  let reversed = false;
  const scheduler = vi.spyOn(encounters, "createEncounterQueue").mockImplementation(() => ({
    pending: (["low-barrier", "tall-barrier"] as const).map((_, index, patterns) => ({
      id: index + 1, patternId: patterns[reversed ? 1 - index : index], trackAngle: 0, centerAngle: 720,
      centerAtActiveMs: secondLap, leadDegrees: 120, warningIssued: false, timingMarkerIssued: false,
    })),
    fill() {},
    shift() {},
  }));
  // Inject only the solver result to land on both exact endpoints; use actual travel, paint and scoring.
  const solve = vi.spyOn(contact, "findContact").mockImplementation((span, polygon) => {
    if (span.startMs > lowerMs || span.endMs < upperMs + 0.001) return null;
    return polygon.length === 3
      ? { lowerMs, upperMs: upperMs + 0.001, confirmedAtMs: upperMs + 0.001 }
      : { lowerMs: Math.min(lowerMs + 0.003, upperMs), upperMs, confirmedAtMs: upperMs };
  });
  try {
    for (const partition of [[8750], [4300, 4400, 8695, secondLap, secondLap + 0.004, 8750]]) {
      const run = createRun({ initialTier: 2 });
      reversed = partition.length > 1;
      const events: GameEvent[] = [];
      run.subscribe((event) => events.push(event));
      run.start();
      partition.forEach((time) => run.update(time));
      const snapshot = run.getSnapshot();
      expect(snapshot.state).toBe("ended");
      expect(snapshot.activeElapsedMs).toBe(upperMs);
      expect(snapshot.bonusPoints).toBe(earnsBonus ? 40 : 20);
      const completions = events.filter((event) => event.type === "track-completed");
      expect(completions).toHaveLength(earnsBonus ? 2 : 1);
      completions.forEach((event, index) => {
        expect(event).toMatchObject({ cycle: index + 1, points: 20 });
        expect(event.atMs).toBeCloseTo(secondLap * (index + 1) / 2, 8);
      });
      expect(snapshot.trackCoverage).toBeGreaterThanOrEqual(earnsBonus ? 0 : 0.999);
      if (earnsBonus) expect(snapshot.trackCoverage).toBeLessThan(0.001);
      const total = Math.floor(upperMs / 100) + (earnsBonus ? 40 : 20);
      expect(events.at(-1)).toEqual({ type: "collision", finalScore: total });
      expect(snapshot.finalScore).toBe(total);
      expect(snapshot.scoreSubmission).toEqual({ score: total, submitted: false });
    }
  } finally {
    solve.mockRestore();
    scheduler.mockRestore();
  }
});
