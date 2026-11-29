import { describe, expect, it } from "vitest";
import { createCertifiedRun } from "@/modes/endless/run/run";
import { OBSTACLE_CATALOG } from "@/modes/endless/rules/obstacle-catalog";
import { SIMPLIFIED_PROFILE } from "@/modes/endless/rules/profiles";
import { angleOnPath, createCertifiedSchedule, makeSpeedPath } from "@/modes/endless/rules/certified-schedule";
import { jumpLandingAge } from "@/game/motion/motion-spans";

describe("Simplified certified encounters", () => {
  it.each(["mid-aircraft", "high-aircraft"] as const)("warns for %s only after the previous route's latest landing", (patternId) => {
    const profile = SIMPLIFIED_PROFILE;
    const clock = { activeMs: 0, ordinaryMs: 0, angle: 0, ordinaryAngle: 0, excludedUntil: 0, tierFloor: 4 };
    const schedule = createCertifiedSchedule(profile);
    const previous = schedule.admit("kiosk", 6000, clock)!;
    const window = previous.certificate.window!;
    const latestLanding = window.closeMs + jumpLandingAge(window.hold.maxMs, profile.motion);
    const unsafe = createCertifiedSchedule(profile).admit(patternId, 8800, clock)!;
    expect(unsafe.certificate.warningDeadlineMs).toBeLessThan(latestLanding);
    expect(schedule.admit(patternId, 8800, clock)).toBeNull();
    const next = schedule.admit(patternId, 12500, clock)!;
    const published: number[] = [];
    while (Number.isFinite(schedule.nextBoundary())) {
      expect(schedule.publish(schedule.nextBoundary(), (cue) => {
        if (cue.encounterId === next.id && cue.kind === "warning") {
          expect(cue.kind).toBe("warning");
          published.push(cue.atMs);
        }
        return true;
      })).toBe(true);
    }
    expect(published).toHaveLength(1);
    expect(published[0]).toBeGreaterThanOrEqual(Math.max(latestLanding, previous.certificate.exitMs));
    expect(published[0]).toBe(next.certificate.warningDeadlineMs);
  });

  it.each(["mid-aircraft", "high-aircraft"] as const)("keeps %s warning lead at the seam", (patternId) => {
    const profile = SIMPLIFIED_PROFILE;
    const centerMs = 360 / profile.speedDegreesPerMs[4];
    const run = createCertifiedRun({ profile, initialTier: 5, initialApproaches: [{ patternId, centerMs }] });
    const warnings: number[] = [];
    run.setCueOutput(({ kind, publishedAtMs }) => {
      if (kind === "warning") warnings.push(publishedAtMs);
      return true;
    });
    run.start();
    const ray = Math.min(...OBSTACLE_CATALOG[patternId].points.map(({ x, y }) => Math.atan2(y, x)));
    const passage = centerMs + (ray - Math.asin(0.056)) * 180 / Math.PI /
      (profile.speedDegreesPerMs[4] + 0.0032);
    run.advance(30000);
    expect(warnings).toHaveLength(1);
    expect(passage - warnings[0]).toBeCloseTo(1500, 8);
    run.advance(10000);
    run.advance(10000);
    expect(run.getEncounters()).toHaveLength(0);
    expect(run.getSnapshot().state).toBe("active");
  });

  it.each(["density", "spacing"] as const)("rejects an inherited tier-four %s conflict and admits a later route", (conflict) => {
    const profile = SIMPLIFIED_PROFILE;
    const schedule = createCertifiedSchedule(profile);
    const base = { activeMs: 117000, ordinaryMs: 117000, angle: 0, ordinaryAngle: 0, excludedUntil: 0, tierFloor: 1 };
    const path = makeSpeedPath(profile, base);
    const clockAt = (at: number) => ({ ...base, activeMs: at, ordinaryMs: at, angle: angleOnPath(path, at), ordinaryAngle: angleOnPath(path, at) });
    for (const center of conflict === "density" ? [120000, 122500, 125000, 127500] : [127500]) {
      const clock = clockAt(center - 2000);
      schedule.clearPassed(clock);
      expect(schedule.admit("high-aircraft", center, clock)).not.toBeNull();
      expect(schedule.publish(schedule.nextBoundary(), () => true)).toBe(true);
    }
    const now = clockAt(129700);
    const history = schedule.pacing();
    const promised = schedule.encounters();
    const candidate = conflict === "density" ? 133000 : 131600;
    expect(createCertifiedSchedule(profile).admit("high-aircraft", candidate, now)).not.toBeNull();
    expect(schedule.admit("high-aircraft", candidate, now)).toBeNull();
    expect(schedule.pacing()).toEqual(history);
    expect(schedule.encounters()).toEqual(promised);
    expect(schedule.admit("high-aircraft", 140000, now)).not.toBeNull();
  });
  const buildingAndLow = ["kiosk", "tower", "spire", "low-aircraft"] as const;
  const playableEndpoints = [
    ...buildingAndLow.flatMap((id) => (["openMs", "closeMs"] as const).flatMap((start) =>
      (["minMs", "maxMs"] as const).map((hold) => [id, start, hold] as const))),
    ["mid-aircraft", "openMs", "minMs"], ["high-aircraft", "openMs", "minMs"],
  ] as const;
  it.each(playableEndpoints)(
    "publishes the full playable response for %s (%s, %s)", (patternId, start, holdLength) => {
      const profile = SIMPLIFIED_PROFILE;
      const centerMs = 8000;
      const run = createCertifiedRun({ profile, initialTier: 5, initialApproaches: [{ patternId, centerMs }] });
      const cues: { kind: string; publishedAtMs: number }[] = [];
      run.setCueOutput((cue) => { cues.push(cue); return true; });
      run.start();
      const { certificate } = run.getEncounters()[0];
      run.advance(15000);
      expect(cues).toHaveLength(1);
      expect(cues[0].kind).toBe("warning");
      if (certificate.window) {
        const { openMs, closeMs, hold } = certificate.window;
        expect(closeMs - openMs).toBeGreaterThanOrEqual(500);
        expect(openMs - cues[0].publishedAtMs).toBeGreaterThanOrEqual(1500);
        run.advance(15000);
        expect(run.getSnapshot().activeMs).toBe(openMs);
        expect(cues[1]).toMatchObject({ kind: "opening", publishedAtMs: openMs });
        if (start === "closeMs") run.advance(closeMs - openMs);
        expect(run.getSnapshot().activeMs).toBe(certificate.window[start]);
        run.inputDown();
        run.advance(hold[holdLength]);
        run.inputUp();
      } else {
        const leadingRay = Math.min(...OBSTACLE_CATALOG[patternId].points.map(({ x, y }) => Math.atan2(y, x)));
        const passage = centerMs + (leadingRay - Math.asin(0.056)) * 180 / Math.PI /
          (profile.speedDegreesPerMs[4] - certificate.solids[0].degreesPerMs);
        expect(passage - cues[0].publishedAtMs).toBeGreaterThanOrEqual(1500 - 1e-8);
        run.advance(15000);
        expect(cues[1]).toMatchObject({ kind: "near", publishedAtMs: certificate.angularPassageStartMs });
      }
      run.advance(15000);
      expect(run.getSnapshot().state).toBe("active");
      expect(run.getEncounters()).toHaveLength(0);
      expect(cues.map(({ kind }) => kind)).toEqual(certificate.window ? ["warning", "opening"] : ["warning", "near"]);
    },
  );

  it("measures uninterrupted endpoint laps, capped pacing and serialized warnings in ordinary play", () => {
    const profile = SIMPLIFIED_PROFILE;
    const run = createCertifiedRun({ profile });
    const starts = new Map<number, number>();
    const travel = new Map<number, number>();
    const anchors = new Map<number, ReturnType<typeof run.getPacingHistory>[number]>();
    let releaseAt: number | null = null;
    let priorExit = 0;
    const seen = new Set<string>();
    run.setCueOutput((cue) => {
      if (cue.kind === "warning") {
        expect(cue.publishedAtMs).toBeGreaterThanOrEqual(priorExit);
        priorExit = cue.certificate.exitMs;
        seen.add(cue.certificate.patternId);
      } else if (cue.kind === "opening") {
        run.inputDown();
        releaseAt = cue.publishedAtMs + cue.certificate.window!.hold.minMs;
      }
      return true;
    });
    run.start();
    for (let frame = 0; frame < 10000; frame++) {
      const before = run.getSnapshot();
      expect(before.state).toBe("active");
      starts.set(before.tier, starts.get(before.tier) ?? before.ordinaryAngle);
      if (releaseAt !== null && before.activeMs >= releaseAt) { run.inputUp(); releaseAt = null; }
      run.advance(releaseAt === null ? 32 : Math.min(32, releaseAt - before.activeMs));
      const after = run.getSnapshot();
      expect(run.getVisibleSolids().length).toBeLessThanOrEqual(1);
      if (after.tier === before.tier) travel.set(after.tier, after.ordinaryAngle - starts.get(after.tier)!);
      if (before.tier === 5 && after.activeMs > before.activeMs) {
        expect((after.angle - before.angle) / (after.activeMs - before.activeMs)).toBeCloseTo(profile.speedDegreesPerMs[4], 9);
        for (const anchor of run.getPacingHistory()) anchors.set(anchor.id, anchor);
      }
      if ((travel.get(5) ?? 0) >= 1800 && seen.size === 6) break;
    }
    expect(travel.get(1)).toBeGreaterThanOrEqual(360);
    expect(travel.get(5)).toBeGreaterThanOrEqual(1800);
    expect(seen.size).toBe(6);
    const ordered = [...anchors.values()].filter(({ ordinaryAngle }) => ordinaryAngle >= starts.get(5)!)
      .sort((a, b) => a.ordinaryAngle - b.ordinaryAngle);
    expect(ordered.length).toBeGreaterThan(4);
    ordered.forEach((start, index) => {
      if (index) expect(start.ordinaryMs - ordered[index - 1].ordinaryMs).toBeGreaterThanOrEqual(profile.tier5MinEncounterGapMs);
      const count = ordered.slice(index).filter(({ ordinaryAngle }) => ordinaryAngle - start.ordinaryAngle < 360)
        .reduce((sum, item) => sum + item.solidCount, 0);
      expect(count).toBeLessThanOrEqual(profile.tier5MaxSolidsPerRollingLap);
    });
  });

  it("renews a Simplified Kiosk twice while retaining the whole window and frozen progress", () => {
    const run = createCertifiedRun({ profile: SIMPLIFIED_PROFILE, initialApproaches: [
      { patternId: "kiosk", centerMs: 6000 }, { patternId: "kiosk", centerMs: 14000 },
    ] });
    const cues: string[] = [];
    run.setCueOutput(({ kind, approachRevision }) => { cues.push(`${approachRevision}:${kind}`); return true; });
    run.start();
    run.advance(10000);
    run.advance(10000);
    const frozen = run.getSnapshot();
    const [target, neighbor] = run.getEncounters();
    expect(neighbor.warned).toBe(false); // Simplified never warns for a later approach before clearance.
    for (let revision = 1; revision <= 2; revision++) {
      run.pause();
      expect(run.resume(true)).toBe(true);
      run.advance(10000);
      const [encounter] = run.getEncounters();
      const { openMs, closeMs } = encounter.certificate.window!;
      expect(encounter).toMatchObject({ id: target.id, approachRevision: revision });
      expect(run.getEncounters()[1]).toEqual(neighbor);
      expect(closeMs - openMs).toBe(500);
      expect(run.getSnapshot()).toMatchObject({ activeMs: openMs, ordinaryMs: frozen.ordinaryMs, ordinaryAngle: frozen.ordinaryAngle });
    }
    expect(cues).toEqual(["0:warning", "0:opening", "1:warning", "1:opening", "2:warning", "2:opening"]);
  });

  it.each([[5900, false], [6500, true]] as const)("reprojects tier-five reservations at an original gap of %s ms", (gap, renewed) => {
    const run = createCertifiedRun({ profile: SIMPLIFIED_PROFILE, initialTier: 5, initialApproaches: [
      { patternId: "kiosk", centerMs: 6000 }, { patternId: "kiosk", centerMs: 6000 + gap },
    ] });
    const cues: string[] = [];
    run.setCueOutput(({ kind }) => { cues.push(kind); return true; });
    run.start();
    run.advance(15000);
    run.advance(15000);
    const before = run.getEncounters();
    const history = run.getPacingHistory();
    run.pause();
    expect(run.resume(true)).toBe(renewed);
    if (renewed) {
      expect(run.getEncounters()[1].certificate).toEqual(before[1].certificate);
      expect(run.getPacingHistory().map(({ id }) => id)).toEqual(history.map(({ id }) => id));
      expect(run.getPacingHistory()[1].ordinaryMs).toBeCloseTo(history[1].ordinaryMs - 1600, 9);
    } else {
      expect(run.getEncounters()).toEqual(before);
      expect(run.getPacingHistory()).toEqual(history);
      expect(cues).toEqual(["warning", "opening"]);
    }
  });
});
