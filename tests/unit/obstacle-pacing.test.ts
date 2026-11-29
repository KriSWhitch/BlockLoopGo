import { describe, expect, it, vi } from "vitest";
import { createCertifiedRun } from "@/modes/endless/run/certified-run";
import { STANDARD_PROFILE, SIMPLIFIED_PROFILE } from "@/modes/endless/rules/profiles";
import { OBSTACLE_CATALOG, obstacleAngleAt } from "@/modes/endless/rules/obstacle-catalog";
import type { ScheduledObstacle } from "@/modes/endless/types/endless";
import * as separation from "@/modes/endless/rules/obstacle-separation";
import { separationPlacement } from "../fixtures/obstacle-separation";
import { createPlayfieldGeometry } from "@/game/geometry/playfield-geometry";
import { OBSTACLE_KNOCKOUT_RADIUS } from "@/game/geometry/obstacle-footprint";
import { REFERENCE_VIEWPORTS } from "../fixtures/playfield";

describe("obstacle pacing", () => {
  it.each([false, true])("handles overlap at the preferred position (exhaustion: %s)", (exhaust) => {
    const profile = { ...STANDARD_PROFILE, patterns: STANDARD_PROFILE.patterns.slice(0, 1) };
    const run = createCertifiedRun({ profile, randomSource: () => 0.5 });
    let releaseAt = Infinity;
    run.setCueOutput(({ kind, atMs, certificate }) => {
      if (kind === "opening" && certificate.window) {
        run.inputDown();
        releaseAt = atMs + certificate.window.hold.minMs;
      }
      return true;
    });
    run.start();
    expect(run.getOpening()).not.toBeNull();
    const clearance = separation.hasSeparatedObstacles;
    const trials: { angle: number; now: number }[] = [];
    const check = vi.spyOn(separation, "hasSeparatedObstacles").mockImplementation((solids, now, padding) => {
      const candidate = solids.find(({ id }) => id === "4:0");
      if (!candidate) return clearance(solids, now, padding);
      trials.push({ angle: candidate.angle, now });
      if (!exhaust && trials.length > 1) return clearance(solids, now, padding);
      const overlap = ["overlap-a", "overlap-b"].map((id) =>
        separationPlacement(id, "high-aircraft", 0, -0.016, now, now + 100));
      return clearance([...solids, ...overlap], now, padding);
    });
    try {
      for (let frame = 0; frame < 1000; frame++) {
        const { activeMs, state } = run.getSnapshot();
        if (state !== "active" || (!exhaust && trials.length >= 2)) break;
        if (activeMs >= releaseAt) {
          run.inputUp();
          releaseAt = Infinity;
        }
        run.advance(Math.min(16, releaseAt - activeMs));
      }
      expect(trials[1].angle - trials[0].angle).toBeCloseTo(5, 6);
      if (exhaust) {
        expect(new Set(trials.map(({ now }) => now)).size).toBeGreaterThan(1);
        for (const { angle } of trials) {
          expect((angle - trials[0].angle) / 5).toBeCloseTo(Math.round((angle - trials[0].angle) / 5), 6);
        }
        expect(run.getSnapshot()).toMatchObject({ state: "ended", cadenceFailure: true });
        expect(run.getCadenceState()?.committedPoints.at(-1)?.encounterId).toBe(3);
      } else {
        expect(trials).toHaveLength(2);
        expect(run.getCadenceState()?.committedPoints.at(-1)?.encounterId).toBe(4);
        expect(run.getSnapshot().cadenceFailure).toBe(false);
      }
    } finally {
      check.mockRestore();
    }
  });

  // Independent polar bounds: either entire radial bands or entire swept angular intervals are disjoint.
  function independentlyClear(a: ScheduledObstacle, b: ScheduledObstacle, start: number, end: number, padding: number) {
    const bounds = (solid: ScheduledObstacle) => {
      const points = OBSTACLE_CATALOG[solid.variant].points;
      const angles = points.map(({ x, y }) => Math.atan2(y, x) * 180 / Math.PI);
      const inner = Math.min(...points.map(({ x }) => x));
      const extraAngle = Math.asin(padding / inner) * 180 / Math.PI;
      return {
        inner: inner - padding, outer: Math.max(...points.map(({ x, y }) => Math.hypot(x, y))) + padding,
        lo: Math.min(...angles) - extraAngle, hi: Math.max(...angles) + extraAngle,
      };
    };
    const p = bounds(a), q = bounds(b);
    if (p.outer < q.inner || q.outer < p.inner) return true;
    const offset = (t: number) => obstacleAngleAt(b, t) - obstacleAngleAt(a, t);
    const lo = Math.min(offset(start), offset(end)) + q.lo - p.hi;
    const hi = Math.max(offset(start), offset(end)) + q.hi - p.lo;
    return Math.ceil(lo / 360) > Math.floor(hi / 360);
  }

  const matrix = [STANDARD_PROFILE, SIMPLIFIED_PROFILE].flatMap((profile) =>
    REFERENCE_VIEWPORTS.map(({ width, height }) => ({ profile, difficulty: profile.id, width, height })));
  it.each(matrix)("keeps 100 $difficulty runs clear at projected $width x $height", ({ profile, width, height }) => {
    const { trackRadius } = createPlayfieldGeometry({ width, height, view: "active", playerAngle: 0, radialOffset: 0 });
    const visualPadding = OBSTACLE_KNOCKOUT_RADIUS + 1.5 / trackRadius;
    let concurrent = 0;
    for (let attempt = 1; attempt <= 100; attempt++) {
      let seed = attempt;
      const run = createCertifiedRun({ profile, initialTier: 1 + attempt % 5,
        waitForVisibleFrame: true, randomSource: () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32 });
      let release: number | null = null;
      run.setCueOutput(({ kind, atMs, certificate }) => {
        if (kind === "opening" && certificate.window) {
          run.inputDown();
          release = atMs + certificate.window.hold.minMs;
        }
        return true;
      });
      run.start();
      for (let frame = 0; frame < 1000 && run.getSnapshot().activeMs < 12000; frame++) {
        const { state, activeMs } = run.getSnapshot();
        expect(state, `seed ${attempt} at ${activeMs} ms`).toBe("active");
        if (release !== null && activeMs >= release) {
          run.inputUp();
          release = null;
        }
        const solids = run.getVisibleSolids();
        run.reportVisibleFrame(solids.map(({ id }) => id), activeMs);
        const placed = new Map(run.getEncounters().flatMap(({ certificate }) =>
          certificate.solids.map((solid) => [solid.id, solid] as const)));
        run.advance(release === null ? 16 : Math.min(16, release - activeMs));
        const endMs = run.getSnapshot().activeMs;
        for (const { certificate } of run.getEncounters()) {
          for (const solid of certificate.solids) placed.set(solid.id, solid);
        }
        const activeDuringStep = [...placed.values()].filter(({ visibleFromMs, visibleUntilMs }) =>
          visibleFromMs < endMs && visibleUntilMs > activeMs);
        for (const [i, solid] of activeDuringStep.entries()) {
          for (const other of activeDuringStep.slice(0, i)) {
            const start = Math.max(activeMs, solid.visibleFromMs, other.visibleFromMs);
            const end = Math.min(endMs, solid.visibleUntilMs, other.visibleUntilMs);
            if (start >= end) continue;
            expect(independentlyClear(solid, other, start, end, visualPadding),
              `seed ${attempt}: ${solid.variant}/${other.variant} at ${start} ms`).toBe(true);
            concurrent++;
          }
        }
      }
      expect(run.getSnapshot().activeMs).toBeGreaterThanOrEqual(12000);
      expect(run.getVisibilityEvidence().every(({ visibleLeadMs, minimumLeadMs }) =>
        visibleLeadMs + 1e-8 >= minimumLeadMs)).toBe(true);
    }
    if (profile.id === "standard") expect(concurrent).toBeGreaterThan(0);
  }, 45_000);
  it("holds active travel at the last safe first-frame time without hiding the obstacle", () => {
    const run = createCertifiedRun({
      waitForVisibleFrame: true, initialApproaches: [{ patternId: "kiosk", centerMs: 4000 }],
    });
    run.setCueOutput(() => true);
    run.start();
    const solid = run.getEncounters()[0].certificate.solids[0];
    const deadline = solid.responseDemandMs - solid.minimumLeadMs;
    expect(() => run.reportVisibleFrame([solid.id], 0)).toThrow(/not visible/);
    run.advance(10_000);
    expect(run.getSnapshot().activeMs).toBe(deadline);
    expect(run.getVisibleSolids().map(({ id }) => id)).toContain(solid.id);
    expect(() => run.reportVisibleFrame([solid.id], deadline - 1)).toThrow(/active clock/);
    expect(() => run.reportVisibleFrame([solid.id], deadline + 1)).toThrow(/active clock/);
    expect(() => run.reportVisibleFrame([solid.id, "unknown"], deadline)).toThrow(/not visible/);
    expect(run.getVisibilityEvidence()).toEqual([]);
    run.advance(10_000);
    expect(run.getSnapshot().activeMs).toBe(deadline);
    run.reportVisibleFrame([solid.id], deadline);
    expect(run.getVisibilityEvidence()[0].visibleLeadMs).toBe(solid.minimumLeadMs);
    run.advance(10);
    expect(run.getSnapshot().activeMs).toBe(deadline + 10);
  });

  it("requires a fresh drawn frame after assisted renewal even when the obstacle ID stays the same", () => {
    const run = createCertifiedRun({
      waitForVisibleFrame: true, initialApproaches: [{ patternId: "kiosk", centerMs: 2000 }],
    });
    run.setCueOutput(() => true);
    run.start();
    const original = run.getEncounters()[0].certificate.solids[0];
    run.advance(10_000);
    const originalDeadline = original.responseDemandMs - original.minimumLeadMs;
    expect(run.getSnapshot().activeMs).toBe(originalDeadline);
    run.reportVisibleFrame([original.id], originalDeadline);
    run.advance(10_000);
    run.advance(10_000);
    const before = run.getSnapshot();
    expect(before.activeMs).toBe(original.responseDemandMs);
    run.pause();
    expect(run.resume(true)).toBe(true);

    const { approachRevision, certificate } = run.getEncounters()[0];
    const renewed = certificate.solids[0];
    expect(approachRevision).toBe(1);
    expect(renewed.id).toBe(original.id);
    expect(run.getVisibilityEvidence()).toEqual([]);
    expect(() => run.reportVisibleFrame([original.id], originalDeadline)).toThrow(/active clock/);

    run.advance(10_000);
    const deadline = renewed.responseDemandMs - renewed.minimumLeadMs;
    expect(run.getSnapshot()).toMatchObject({ activeMs: deadline, ordinaryMs: before.ordinaryMs });
    expect(run.getVisibleSolids().map(({ id }) => id)).toEqual([renewed.id]);
    run.reportVisibleFrame([renewed.id], deadline);
    expect(run.getVisibilityEvidence()[0].visibleLeadMs).toBe(renewed.minimumLeadMs);
    run.advance(10_000);
    expect(run.getSnapshot()).toMatchObject({
      activeMs: renewed.responseDemandMs, ordinaryMs: before.ordinaryMs,
    });
  });
});
