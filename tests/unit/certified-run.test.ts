import { describe, expect, it } from "vitest";
import { createCertifiedRun } from "@/modes/endless/run/run";
import { createCertifiedPresentation } from "@/modes/endless/run/certified-presentation";
import { STANDARD_PROFILE } from "@/modes/endless/rules/profiles";
import { MAX_ACTIVE_FRAME_DELTA_MS } from "@/game/motion/frame-clock";
import { OBSTACLE_CATALOG } from "@/modes/endless/rules/obstacle-catalog";
import { VISIBLE_LEAD_FRAME_GUARD_MS } from "@/modes/endless/rules/route-certificates";

describe("certified Standard run", () => {
  it("keeps every active rolling lap populated and the opening response within one lap", () => {
    const run = createCertifiedRun();
    let releaseAt: number | null = null;
    run.setCueOutput((cue) => {
      if (cue.kind === "opening") {
        run.inputDown();
        releaseAt = cue.atMs + cue.certificate.window!.hold.minMs;
      }
      return true;
    });
    run.start();

    for (let frame = 0; frame < 3000 && run.getSnapshot().state === "active"; frame++) {
      if (releaseAt !== null && run.getSnapshot().activeMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      run.advance(16);
    }

    const cadence = run.getCadenceState();
    expect(cadence).not.toBeNull();
    const points = cadence!.committedPoints.map(({ responseTravelDegrees }) => responseTravelDegrees);
    expect(points.length).toBeGreaterThan(3);
    expect(points[0]).toBeLessThanOrEqual(360);
    for (let index = 1; index < points.length; index++) {
      expect(points[index]! - points[index - 1]!).toBeLessThan(360);
    }
    for (let end = 360; end <= run.getSnapshot().ordinaryAngle; end += 1) {
      expect(points.filter((point) => point > end - 360 && point <= end).length).toBeGreaterThanOrEqual(1);
    }
  });

  it.each([[1, 5], [2, 6], [3, 7], [4, 8], [5, 9]] as const)(
    "meets the tier-%i fixed-window response target",
    (tier, targetCount) => {
    let seed = tier;
    const run = createCertifiedRun({
      initialTier: tier,
      profile: {
        ...STANDARD_PROFILE,
        survivalThresholds: [0, 1_000_000_000, 2_000_000_000, 3_000_000_000, 4_000_000_000],
      },
      randomSource: () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 0x1_0000_0000;
      },
    });
    let releaseAt: number | null = null;
    run.setCueOutput((cue) => {
      if (cue.kind === "opening") {
        run.inputDown();
        releaseAt = cue.atMs + cue.certificate.window!.hold.minMs;
      }
      return true;
    });
    run.start();

    for (let frame = 0; frame < 3000 && run.getSnapshot().state === "active"; frame++) {
      const before = run.getSnapshot();
      if (before.ordinaryAngle >= 2160) break;
      if (releaseAt !== null && before.activeMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      run.advance(releaseAt === null ? 16 : Math.min(16, releaseAt - before.activeMs));
    }

    const snapshot = run.getSnapshot();
    const points = run.getCadenceState()!.committedPoints
      .map(({ responseTravelDegrees }) => responseTravelDegrees);
    const inWindow = points.filter((point) => point > 0 && point <= 1800);
    expect(snapshot.state).toBe("active");
    expect(snapshot.ordinaryAngle).toBeGreaterThanOrEqual(2160);
    expect(inWindow.length).toBeGreaterThanOrEqual(targetCount);
    expect(inWindow[0]).toBeLessThanOrEqual(360);
    for (let index = 1; index < inWindow.length; index++) {
      expect(inWindow[index]! - inWindow[index - 1]!).toBeLessThan(360);
    }
    for (let start = 0; start <= 1800; start += 1) {
      const count = points.filter((point) => point > start && point <= start + 360).length;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(2);
    }
    },
  );

  it("rebases the cadence window at the exact tier-transition travel angle", () => {
    const profile = { ...STANDARD_PROFILE, patterns: [STANDARD_PROFILE.patterns[0]!] };
    const run = createCertifiedRun({ profile, randomSource: () => 0.5 });
    let releaseAt: number | null = null;
    run.setCueOutput((cue) => {
      if (cue.kind === "opening") {
        run.inputDown();
        releaseAt = cue.atMs + cue.certificate.window!.hold.minMs;
      }
      return true;
    });
    run.start();

    for (let frame = 0; frame < 2000 && run.getSnapshot().ordinaryMs < 10_000; frame++) {
      const before = run.getSnapshot();
      if (releaseAt !== null && before.activeMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      run.advance(16);
    }

    const snapshot = run.getSnapshot();
    const cadence = run.getCadenceState()!;
    expect(snapshot.state).toBe("active");
    expect(snapshot.activeMs).toBeGreaterThanOrEqual(10_000);
    expect(snapshot.ordinaryMs).toBeGreaterThanOrEqual(10_000);
    expect(cadence.tier).toBe(2);
    expect(cadence.tierWindowStartTravelDegrees, JSON.stringify({ snapshot, cadence })).toBeCloseTo(720, 8);
    expect(cadence.tierWindowEndTravelDegrees).toBeCloseTo(2520, 8);
    expect(cadence.committedPoints.some(({ responseTravelDegrees }) => responseTravelDegrees <= 720)).toBe(true);
  });

  it("varies identities and absolute positions across 20 certified openings", () => {
    const signatures = new Map<string, number>();
    const identitySequences = new Set<string>();
    const sectors = [new Set<number>(), new Set<number>(), new Set<number>()];
    const randomFor = (seed: number) => () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x1_0000_0000;
    };
    for (let attempt = 0; attempt < 20; attempt++) {
      const random = randomFor(attempt + 1);
      let sampleCount = 0;
      const randomSource = () => { sampleCount++; return random(); };
      const run = createCertifiedRun({ randomSource });
      run.start();
      const opening = run.getOpening()!;
      expect(opening.encounters).toHaveLength(3);
      expect(opening.relativePositionsDegrees).toHaveLength(3);
      expect(opening.relativeAngularGaps.every((gap) => gap >= 5 && gap <= 355 &&
        Math.abs(gap / 5 - Math.round(gap / 5)) < 1e-8)).toBe(true);
      signatures.set(opening.signature, (signatures.get(opening.signature) ?? 0) + 1);
      const identitySequence = opening.encounters.map(({ patternId }) => patternId).join(">");
      identitySequences.add(identitySequence);
      opening.relativePositionsDegrees.forEach((position, rank) => sectors[rank].add(Math.floor(position / 90)));
      const samplesAtStart = sampleCount;
      run.advance(500);
      expect(sampleCount).toBe(samplesAtStart);
      expect(run.getOpening()).toBe(opening);
    }
    expect(signatures.size).toBeGreaterThanOrEqual(8);
    expect(Math.max(...signatures.values())).toBeLessThanOrEqual(4);
    expect(identitySequences.size).toBeGreaterThanOrEqual(3);
    expect(sectors.every((covered) => covered.size >= 3), JSON.stringify(sectors.map((covered) => [...covered]))).toBe(true);
  });

  it("records the first rendered solid frame separately from predicted visibility", () => {
    const run = createCertifiedRun({
      initialApproaches: [{ patternId: "kiosk", centerMs: 4000 }],
    });
    run.setCueOutput(() => true);
    run.start();
    const solid = run.getVisibleSolids()[0] ??
      run.getEncounters()[0].certificate.solids[0];
    run.advance(solid.scheduledVisibleFromMs + 50);
    const visible = run.getVisibleSolids();
    expect(visible).toContainEqual(solid);
    run.reportVisibleFrame(visible.map(({ id }) => id), run.getSnapshot().activeMs);
    expect(run.getVisibilityEvidence()).toMatchObject([{
      solidId: solid.id,
      scheduledVisibleFromMs: solid.scheduledVisibleFromMs,
      firstVisibleFrameMs: solid.scheduledVisibleFromMs + 50,
      predictedResponseDemandMs: solid.predictedResponseDemandMs,
      visibleLeadMs: solid.minimumLeadMs + VISIBLE_LEAD_FRAME_GUARD_MS - 50,
      lateRenderDeferralMs: 50,
      minimumLeadMs: solid.minimumLeadMs,
    }]);
  });

  it("limits render catch-up only for Standard, not Simplified", () => {
    const presentation = createCertifiedPresentation();
    expect(presentation.maxActiveFrameDeltaMs()).toBe(MAX_ACTIVE_FRAME_DELTA_MS);

    presentation.setNextDifficulty("simplified");
    presentation.start();
    expect(presentation.maxActiveFrameDeltaMs()).toBeUndefined();
  });

  it("discards surplus delta at warning and opening, even when publication is delayed", () => {
    const run = createCertifiedRun();
    const actual: number[] = [];
    run.start();
    const first = run.getEncounters()[0].certificate;
    run.advance(10000);
    expect(run.getSnapshot().activeMs).toBe(first.warningDeadlineMs);
    run.advance(10000);
    expect(run.getSnapshot().activeMs).toBe(first.warningDeadlineMs);
    run.setCueOutput(({ atMs }) => {
      expect(run.getSnapshot().activeMs).toBe(atMs);
      actual.push(atMs);
      return true;
    });
    run.advance(10000);
    expect(run.getSnapshot().activeMs).toBe(first.warningDeadlineMs);
    run.advance(10000);
    expect(run.getSnapshot().activeMs).toBe(first.window!.openMs);
    expect(actual).toEqual([first.warningDeadlineMs, first.window!.openMs]);
    expect(run.getEncounters()[0].certificate.window).toEqual(first.window);
  });

  describe("Resume Assistance", () => {
    it("publishes the full renewed window twice without advancing either ordinary clock during the prefix", () => {
      const run = createCertifiedRun({ initialApproaches: [{ patternId: "kiosk", centerMs: 2000 }] });
      const cues: { kind: string; approachRevision: number; publishedAtMs: number }[] = [];
      run.setCueOutput((cue) => { cues.push(cue); return true; });
      run.start();
      run.advance(10000);
      run.advance(10000);
      const frozen = run.getSnapshot();
      const id = run.getEncounters()[0].id;
      for (let revision = 1; revision <= 2; revision++) {
        run.pause();
        expect(run.resume(true)).toBe(true);
        run.advance(10000);
        const { certificate, approachRevision } = run.getEncounters()[0];
        const { openMs, closeMs } = certificate.window!;
        expect(approachRevision).toBe(revision);
        expect(run.getEncounters()[0].id).toBe(id);
        expect(run.getSnapshot()).toMatchObject({ activeMs: openMs, ordinaryMs: frozen.ordinaryMs,
          ordinaryAngle: frozen.ordinaryAngle, trackCoverage: frozen.trackCoverage });
        expect(closeMs - openMs).toBe(100);
        expect(cues.slice(-2).map((cue) => [cue.approachRevision, cue.kind])).toEqual([[revision, "warning"], [revision, "opening"]]);
      }
      run.advance(1);
      expect(run.getSnapshot().ordinaryMs).toBe(frozen.ordinaryMs + 1);
    });

    it("preserves earned score, tier, and painted progress while replaying the safe approach", () => {
      const run = createCertifiedRun({ initialApproaches: [{ patternId: "kiosk", centerMs: 2000 }] });
      run.setCueOutput(() => true);
      run.start();
      run.advance(10000);
      run.advance(10000);
      const before = run.getSnapshot();

      run.pause();
      expect(run.resume(true)).toBe(true);
      run.advance(10000);

      expect(run.getSnapshot()).toMatchObject({
        ordinaryMs: before.ordinaryMs,
        ordinaryAngle: before.ordinaryAngle,
        survivalPoints: before.survivalPoints,
        bonusPoints: before.bonusPoints,
        trackCoverage: before.trackCoverage,
        tier: before.tier,
      });
    });

    it("uses ordinary Resume without changing an encounter when assistance is not committed", () => {
      const run = createCertifiedRun({ initialApproaches: [{ patternId: "kiosk", centerMs: 2000 }] });
      run.setCueOutput(() => true);
      run.start();
      run.advance(10000);
      const before = run.getEncounters();

      run.pause();
      expect(run.resume(false)).toBe(false);

      expect(run.getEncounters()).toEqual(before);
    });

    it.each([["conflicting already-warned aircraft", 4, 2450, false], ["fifth-tier ordinary spacing", 5, 2830, false],
      ["valid fifth-tier reprojected reservations", 5, 3600, true]] as const)(
      "handles %s during assisted resume", (_label, initialTier, centerMs, accepted) => {
        const run = createCertifiedRun({ initialTier, initialApproaches: [
          { patternId: "kiosk", centerMs: 2000, publishNoLaterThan: 400 },
          { patternId: "high-aircraft", centerMs, publishNoLaterThan: 400 },
        ] });
        const cues: string[] = [];
        run.setCueOutput(({ kind }) => { cues.push(kind); return true; });
        run.start();
        run.advance(10000);
        run.advance(10000);
        const before = run.getEncounters();
        const history = run.getPacingHistory();
        expect(before.every(({ warned }) => warned)).toBe(true);
        run.pause();
        expect(run.resume(true)).toBe(accepted);
        if (accepted) {
          expect(run.getEncounters()[0].approachRevision).toBe(1);
          expect(run.getEncounters()[1]).toEqual(before[1]);
          const renewed = run.getPacingHistory();
          expect(renewed.map(({ id }) => id)).toEqual(history.map(({ id }) => id));
          expect(renewed[1].ordinaryMs).toBeCloseTo(
            history[1].ordinaryMs - 650 - (VISIBLE_LEAD_FRAME_GUARD_MS - MAX_ACTIVE_FRAME_DELTA_MS), 9,
          );
        } else {
          expect(run.getEncounters()).toEqual(before);
          expect(run.getPacingHistory()).toEqual(history);
          expect(cues).toEqual(["warning", "warning", "opening"]);
        }
      },
    );
  });

  it.each([["mid-aircraft", 1500], ["mid-aircraft", 3125], ["high-aircraft", 1500], ["high-aircraft", 3125]] as const)(
    "publishes the grounded %s warning at least 200 ms before independent passage at center %s", (patternId, centerMs) => {
      const run = createCertifiedRun({ initialTier: 5, initialApproaches: [{ patternId, centerMs }] });
      const publications: { kind: string; publishedAtMs: number }[] = [];
      run.setCueOutput((cue) => { publications.push(cue); return true; });
      run.start();
      const leadingRay = Math.min(...OBSTACLE_CATALOG[patternId].points.map(({ x, y }) => Math.atan2(y, x)));
      const relativeDegreesPerMs = 0.1152 + 0.016;
      const passage = centerMs + (leadingRay - Math.asin(0.056)) * 180 / Math.PI / relativeDegreesPerMs;
      run.advance(10000);
      expect(publications).toHaveLength(1);
      expect(publications[0].kind).toBe("warning");
      expect(run.getSnapshot().activeMs).toBe(publications[0].publishedAtMs);
      expect(passage - publications[0].publishedAtMs).toBeGreaterThanOrEqual(200 - 1e-8);
      run.advance(1000);
      expect(publications).toHaveLength(2);
      expect(publications[1].kind).toBe("near");
      expect(publications[1].publishedAtMs).toBeCloseTo(passage, 8);
      run.advance(1000);
      expect(run.getSnapshot().state).toBe("active");
      expect(run.getEncounters()).toHaveLength(0);
      expect(publications).toHaveLength(2);
    },
  );

  it.each(["pacing", "paint"] as const)("replays ordinary progression from Ready to measure %s", (measurement) => {
    let seed = 1;
    const run = createCertifiedRun({
      randomSource: () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 0x1_0000_0000;
      },
    });
    const profile = STANDARD_PROFILE;
    const starts = new Map<number, number>();
    const travel = new Map<number, number>();
    const fifthTierAnchors = new Map<number, { ordinaryAngle: number; ordinaryMs: number; solidCount: number }>();
    const patterns = new Set<string>();
    const fifthTierBonuses: number[] = [];
    let releaseAt: number | null = null;
    run.setCueOutput((cue) => {
      patterns.add(cue.certificate.patternId);
      if (cue.kind === "opening") {
        run.inputDown();
        releaseAt = cue.atMs + cue.certificate.window!.hold.minMs;
      }
      return true;
    });
    run.subscribePaint((event) => {
      if (event.tier === 5) fifthTierBonuses.push(event.atMs);
    });
    run.start();
    for (let frame = 0; frame < 12000; frame++) {
      const before = run.getSnapshot();
      expect(before.state).toBe("active");
      starts.set(before.tier, starts.get(before.tier) ?? before.ordinaryAngle);
      if (releaseAt !== null && before.activeMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      const delta = releaseAt === null ? 16 : Math.min(16, releaseAt - before.activeMs);
      run.advance(delta);
      const after = run.getSnapshot();
      expect(run.getVisibleSolids().length).toBeLessThanOrEqual(profile.visibleCaps[after.tier - 1]);
      if (after.tier === before.tier) {
        travel.set(after.tier, after.ordinaryAngle - starts.get(after.tier)!);
      }
      if (before.tier === 5 && after.activeMs > before.activeMs) {
        expect((after.angle - before.angle) / (after.activeMs - before.activeMs)).toBeCloseTo(profile.speedDegreesPerMs[4], 9);
        for (const anchor of run.getPacingHistory()) fifthTierAnchors.set(anchor.id, anchor);
      }
      if (measurement === "pacing" ? (travel.get(5) ?? 0) >= 1800 && patterns.size === 7 : fifthTierBonuses.length >= 2) break;
    }
    if (measurement === "paint") {
      expect(fifthTierBonuses.length).toBeGreaterThanOrEqual(2);
      return;
    }
    for (let tier = 1; tier <= 5; tier++) expect(travel.get(tier)).toBeGreaterThanOrEqual(tier === 5 ? 1800 : 360);
    expect(patterns.size, [...patterns].join(",")).toBe(7);
    const anchors = [...fifthTierAnchors.values()].filter((item) => item.ordinaryAngle >= starts.get(5)!)
      .sort((a, b) => a.ordinaryAngle - b.ordinaryAngle);
    expect(anchors.length).toBeGreaterThan(4);
    for (let i = 0; i < anchors.length; i++) {
      expect(anchors.slice(i).filter((item) => item.ordinaryAngle - anchors[i].ordinaryAngle < 360)
        .reduce((sum, item) => sum + item.solidCount, 0)).toBeLessThanOrEqual(profile.tier5MaxSolidsPerRollingLap);
      if (i) expect(anchors[i].ordinaryMs - anchors[i - 1].ordinaryMs).toBeGreaterThanOrEqual(profile.tier5MinEncounterGapMs);
    }
  });
});
