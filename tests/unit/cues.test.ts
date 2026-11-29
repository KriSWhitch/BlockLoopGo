import { describe, expect, it } from "vitest";
import { canAssistResume, getCueSchedule } from "@/modes/endless/rules/cues";
import { projectedTrackAngle } from "@/modes/endless/rules/encounters";
import type { ObstacleEncounter } from "@/modes/endless/types/endless";
import { createRun } from "@/modes/endless/run/run";

function encounter(patternId: ObstacleEncounter["patternId"]): ObstacleEncounter {
  return { patternId, centerAtActiveMs: 6000, trackAngle: 10, warningIssued: false, timingMarkerIssued: false };
}

describe("obstacle cues and Resume Assistance", () => {
  it("warns for a bird but never gives it a finite jump marker or assistance", () => {
    const bird = encounter("bird");
    const cue = getCueSchedule(bird);
    expect(cue.warningAt).toBeLessThan(bird.centerAtActiveMs);
    expect(cue.response).toBe("stay-grounded");
    expect(Number.isFinite(cue.markerAt)).toBe(false);
    expect(canAssistResume(bird, bird.centerAtActiveMs - 250, false)).toBe(false);
  });

  it("announces at the warning lead and marks the inclusive recommended windows", () => {
    const low = getCueSchedule(encounter("low-barrier"));
    expect(low.warningAt).toBe(3250);
    expect(low.markerAt).toBe(5660);
    expect(canAssistResume(encounter("low-barrier"), low.startOpensAt, false)).toBe(true);
    expect(canAssistResume(encounter("low-barrier"), low.startClosesAt, false)).toBe(true);
    expect(canAssistResume(encounter("low-barrier"), low.startOpensAt - 1, false)).toBe(false);
    expect(canAssistResume(encounter("low-barrier"), low.startClosesAt + 1, false)).toBe(false);
  });

  it("uses the distinct recommended hold window for the tall barrier", () => {
    const schedule = getCueSchedule(encounter("tall-barrier"));
    expect(schedule.markerAt).toBe(5390);
    expect(canAssistResume(encounter("tall-barrier"), schedule.startOpensAt, false)).toBe(true);
    expect(canAssistResume(encounter("tall-barrier"), schedule.startClosesAt, false)).toBe(true);
    expect(canAssistResume(encounter("tall-barrier"), schedule.startOpensAt - 1, false)).toBe(false);
    expect(canAssistResume(encounter("tall-barrier"), schedule.startClosesAt + 1, false)).toBe(false);
  });

  it("does not assist a jump already started for the pending encounter", () => {
    const scheduled = encounter("low-barrier");
    expect(canAssistResume(scheduled, 5588, true)).toBe(false);
    expect(canAssistResume(scheduled, 5500, false)).toBe(false);
  });

  it("re-times an eligible assisted resume without scoring the added approach delay", () => {
    const run = createRun();
    const events: string[] = [];
    run.subscribe((event) => events.push(event.type));
    run.start();
    run.update(5660);
    expect(events).toContain("timing-marker");
    run.pause("manual");
    const score = run.getSnapshot().score;
    const angle = run.getPlayerAngle();
    run.resume(true);
    const next = run.getNextEncounter()!;
    expect(next.trackAngle).toBeCloseTo(projectedTrackAngle(angle, 5660, next.centerAtActiveMs, 1));
    run.update(0);
    run.update(2750);
    expect(run.getSnapshot().score).toBe(score);
    run.update(2850);
    expect(run.getSnapshot().score).toBe(score + 1);
    expect(events.filter((event) => event === "obstacle-warning")).toHaveLength(2);
  });

  it("repeats a pending warning on ordinary resume without moving the encounter", () => {
    const run = createRun();
    const before: number[] = [];
    run.subscribe((event) => { if (event.type === "obstacle-warning") before.push(run.getNextEncounter()!.centerAtActiveMs); });
    run.start();
    run.update(4000);
    run.pause("manual");
    run.resume(false);
    expect(before).toEqual([6000, 6000]);
    expect(run.getNextEncounter()?.centerAtActiveMs).toBe(6000);
  });

  it("does not award score for repeated assisted approach delays", () => {
    const run = createRun();
    run.start();
    run.update(5660);
    run.pause("manual");
    run.resume(true);
    run.update(0);
    run.update(2750);
    const afterFirstApproach = run.getSnapshot().score;
    run.pause("manual");
    run.resume(true);
    run.update(0);
    run.update(2750);
    expect(run.getSnapshot().score).toBe(afterFirstApproach);
    run.update(2850);
    expect(run.getSnapshot().score).toBe(afterFirstApproach + 1);
  });

  it("renews exactly one marker per assisted approach, keeping encounter identity and coverage", () => {
    const run = createRun();
    const markers: number[] = [];
    run.subscribe((event) => {
      if (event.type === "timing-marker") markers.push(run.getSnapshot().activeElapsedMs);
    });
    run.start();
    run.update(5660);
    const identity = run.getNextEncounter()!.id;
    const progress = run.getSnapshot().trackCoverage;
    expect(markers).toEqual([5660]);
    for (let approach = 1; approach <= 2; approach++) {
      run.pause("manual");
      run.resume(true);
      const next = run.getNextEncounter()!;
      expect(next.id).toBe(identity);
      run.update(2749);
      expect(markers).toHaveLength(approach);
      run.update(2750);
      expect(markers).toHaveLength(approach + 1);
      expect(markers.at(-1)).toBeCloseTo(getCueSchedule(next).markerAt, 8);
      expect(run.getSnapshot().trackCoverage).toBe(progress);
    }
  });

  it("does not issue warning or marker events while paused", () => {
    const run = createRun();
    const events: string[] = [];
    run.subscribe((event) => events.push(event.type));
    run.start();
    run.update(3000);
    run.pause("manual");
    const before = events.length;
    run.update(6000);
    expect(events).toHaveLength(before);
  });

  it("keeps the fixed tier-five pattern sequence clearable", () => {
    const run = createRun({ initialTier: 5 });
    run.start();
    run.update(5660);
    run.inputDown();
    run.update(5900);
    run.inputUp();
    run.update(6060);
    expect(run.getNextEncounter()?.patternId).toBe("bird");
    run.update(7400);
    const tall = run.getNextEncounter()!;
    expect(tall.patternId).toBe("tall-barrier");
    run.update(tall.centerAtActiveMs - 480);
    run.inputDown();
    run.update(tall.centerAtActiveMs + 150);
    run.inputUp();
    expect(run.getState()).toBe("active");
  });
});
