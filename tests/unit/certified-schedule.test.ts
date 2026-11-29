import { describe, expect, it, vi } from "vitest";
import { canFollow } from "@/modes/endless/rules/route-certificates";
import { createCertifiedSchedule, makeSpeedPath } from "@/modes/endless/rules/certified-schedule";
import { getStandardCadenceTarget, getStandardTierPacing, STANDARD_PROFILE } from "@/modes/endless/rules/profiles";
import * as separation from "@/modes/endless/rules/obstacle-separation";
import { separationPlacement } from "../fixtures/obstacle-separation";

const profile = STANDARD_PROFILE;
const initial = { activeMs: 0, ordinaryMs: 0, angle: 0, ordinaryAngle: 0, excludedUntil: 0, tierFloor: 1 };

describe("certified schedule transactions", () => {
  it("defines finite five-lap cadence targets for all Standard tiers", () => {
    expect([1, 2, 3, 4, 5].map(getStandardCadenceTarget)).toEqual([
      { tier: 1, encountersPerFiveLaps: 5, travelWindowDegrees: 1800, targetSpacingDegrees: 350 },
      { tier: 2, encountersPerFiveLaps: 6, travelWindowDegrees: 1800, targetSpacingDegrees: 300 },
      { tier: 3, encountersPerFiveLaps: 7, travelWindowDegrees: 1800, targetSpacingDegrees: 1800 / 7 },
      { tier: 4, encountersPerFiveLaps: 8, travelWindowDegrees: 1800, targetSpacingDegrees: 225 },
      { tier: 5, encountersPerFiveLaps: 9, travelWindowDegrees: 1800, targetSpacingDegrees: 200 },
    ]);
  });

  it("rejects a third point in one rolling lap and preserves cadence state atomically", () => {
    const schedule = createCertifiedSchedule(profile, { cadence: true, initialTier: 1 });
    const first = schedule.attemptAtTravel("kiosk", 120, initial);
    const second = schedule.attemptAtTravel("kiosk", 240, initial);
    expect(first.approach).not.toBeNull();
    expect(first.latestAdmissibleAtMs).toBe(first.approach!.certificate.warningDeadlineMs);
    expect(second.approach).not.toBeNull();
    const before = {
      encounters: schedule.encounters(),
      pacing: schedule.pacing(),
      cadence: schedule.getCadenceState(),
    };

    const rejected = schedule.attemptAtTravel("kiosk", 350, initial);
    expect(rejected.approach).toBeNull();
    expect(rejected.latestAdmissibleAtMs).toBeNull();
    expect(schedule.encounters()).toEqual(before.encounters);
    expect(schedule.pacing()).toEqual(before.pacing);
    expect(schedule.getCadenceState()).toEqual(before.cadence);
  });

  it("allows candidate retries through the certificate warning deadline and expires them afterward", () => {
    const schedule = createCertifiedSchedule(profile, { cadence: true, initialTier: 1 });
    const attempt = schedule.attemptAtTravel("kiosk", 120, initial);
    const deadline = attempt.latestAdmissibleAtMs!;
    expect(attempt.approach).not.toBeNull();
    expect(schedule.cadenceDeadlineReached({ ...initial, activeMs: deadline }, deadline)).toBe(false);
    expect(schedule.cadenceDeadlineReached({ ...initial, activeMs: deadline + 1 }, deadline)).toBe(true);
    expect(schedule.cadenceDeadlineReached(initial, null)).toBe(true);
  });

  it("rebases at the transition endpoint without counting the previous-tier point", () => {
    const schedule = createCertifiedSchedule(profile, { cadence: true, initialTier: 1 });
    for (const travel of [200, 480, 720]) {
      expect(schedule.admitAtTravel("kiosk", travel, initial)).not.toBeNull();
    }
    const atTransition = {
      activeMs: 10_000,
      ordinaryMs: 10_000,
      angle: 720,
      ordinaryAngle: 720,
      excludedUntil: 0,
      tierFloor: 1,
    };

    schedule.refreshCadence(atTransition);

    const cadence = schedule.getCadenceState()!;
    expect(cadence.tier).toBe(2);
    expect(cadence.tierWindowStartTravelDegrees).toBe(720);
    expect(cadence.tierWindowEndTravelDegrees).toBe(2520);
    expect(cadence.nextTargetTravelDegrees).toBe(1020);
    expect(cadence.committedPoints).toContainEqual(expect.objectContaining({ responseTravelDegrees: 720 }));
  });

  it("counts a compound encounter once and rejects a response exactly one lap after its predecessor", () => {
    const schedule = createCertifiedSchedule(profile, { cadence: true, initialTier: 4 });
    const compound = schedule.admitAtTravel("kiosk-high", 120, { ...initial, tierFloor: 4 });
    expect(compound?.certificate.solids).toHaveLength(2);
    expect(schedule.getCadenceState()?.committedPoints).toHaveLength(1);
    expect(schedule.getCadenceState()?.committedPoints[0]?.solidCount).toBe(2);
    const before = schedule.getCadenceState();
    expect(schedule.admitAtTravel("kiosk-high", 480, { ...initial, tierFloor: 4 })).toBeNull();
    expect(schedule.getCadenceState()).toEqual(before);
  });

  it("defines bounded Standard lead and upcoming-encounter targets for every tier", () => {
    expect([1, 2, 3, 4, 5].map(getStandardTierPacing)).toEqual([
      { tier: 1, minimumVisibleLeadMs: 1000, upcomingEncounterCount: 1, visibleSolidCap: 1 },
      { tier: 2, minimumVisibleLeadMs: 900, upcomingEncounterCount: 2, visibleSolidCap: 2 },
      { tier: 3, minimumVisibleLeadMs: 800, upcomingEncounterCount: 2, visibleSolidCap: 2 },
      { tier: 4, minimumVisibleLeadMs: 700, upcomingEncounterCount: 3, visibleSolidCap: 3 },
      { tier: 5, minimumVisibleLeadMs: 600, upcomingEncounterCount: 3, visibleSolidCap: 3 },
    ]);
    expect(() => getStandardTierPacing(0)).toThrow(RangeError);
  });

  it("extends a Standard sequence to the first response while preserving distinct encounter and solid counts", () => {
    const tierFour = { ...initial, tierFloor: 4 };
    const schedule = createCertifiedSchedule(profile);
    expect(schedule.admit("mid-aircraft", 3000, tierFour)).not.toBeNull();
    expect(schedule.admit("mid-aircraft", 3700, tierFour)).not.toBeNull();
    expect(schedule.admit("mid-aircraft", 4400, tierFour)).not.toBeNull();

    const encounters = schedule.encounters();
    expect(encounters).toHaveLength(3);
    expect(encounters.map(({ certificate }) => certificate.patternId)).toEqual(["mid-aircraft", "mid-aircraft", "mid-aircraft"]);
    const firstResponse = encounters[0].certificate.responseDemandMs;
    const sequenceVisibleAt = firstResponse - 750;
    const visibleAtSequenceStart = encounters.flatMap(({ certificate }) => certificate.solids)
      .filter(({ visibleFromMs, visibleUntilMs }) => visibleFromMs <= sequenceVisibleAt && sequenceVisibleAt < visibleUntilMs);
    expect(visibleAtSequenceStart).toHaveLength(3);
    expect(visibleAtSequenceStart.every(({ visibleLeadMs }) => visibleLeadMs >= 700)).toBe(true);
  });

  it("rejects an invalid multi-encounter admission without mutating the committed schedule", () => {
    const schedule = createCertifiedSchedule(profile);
    expect(schedule.admit("kiosk", 3000, initial)).not.toBeNull();
    const encountersBefore = schedule.encounters();
    const pacingBefore = schedule.pacing();
    expect(schedule.admitSequence([
      { patternId: "mid-aircraft", centerMs: 5000 },
      { patternId: "unknown-pattern", centerMs: 7000 },
      { patternId: "tower", centerMs: 9000 },
    ], initial)).toBeNull();
    expect(schedule.encounters()).toEqual(encountersBefore);
    expect(schedule.pacing()).toEqual(pacingBefore);
  });

  it("admits a complete opening only when every consecutive route remains safe", () => {
    const schedule = createCertifiedSchedule(profile);
    const admitted = schedule.admitSequence([
      { patternId: "kiosk", centerMs: 6000 },
      { patternId: "kiosk", centerMs: 14000 },
      { patternId: "kiosk", centerMs: 23000 },
    ], initial);

    expect(admitted).not.toBeNull();
    expect(admitted).toHaveLength(3);
    expect(admitted!.slice(1).every((item, index) =>
      canFollow(admitted![index].certificate, item.certificate))).toBe(true);
    expect(admitted!.flatMap(({ certificate }) => certificate.solids)
      .every(({ visibleLeadMs, minimumLeadMs }) => visibleLeadMs >= minimumLeadMs)).toBe(true);
  });

  it("plans speed changes at ordinary survival boundaries, including an active-only prefix", () => {
    const path = makeSpeedPath(profile, { ...initial, activeMs: 9990, ordinaryMs: 9990, angle: 719.28, excludedUntil: 10490 });
    expect(path.slice(0, 2)).toEqual([
      { startsAtMs: 9990, angle: 719.28, degreesPerMs: profile.speedDegreesPerMs[0] },
      { startsAtMs: 10500, angle: 756, degreesPerMs: profile.speedDegreesPerMs[1] },
    ]);
  });

  it("requires publication at the boundary, and never accepts a backdated acknowledgement", () => {
    const schedule = createCertifiedSchedule(profile);
    const route = schedule.admit("kiosk", 2000, initial)!;
    const deadline = route.certificate.warningDeadlineMs;
    expect(schedule.nextBoundary()).toBe(deadline);
    expect(schedule.publish(deadline + 1, () => true)).toBe(false);
    expect(schedule.publish(deadline, () => false)).toBe(false);
    expect(schedule.nextBoundary()).toBe(deadline);
    expect(schedule.publish(deadline, (cue) => {
      expect(cue).toMatchObject({ kind: "warning", atMs: deadline, encounterId: route.id, approachRevision: 0 });
      return true;
    })).toBe(true);
    expect(schedule.nextBoundary()).toBe(route.certificate.window!.openMs);
  });

  it("renews one Kiosk twice with stable identity, a full window and one fresh pair of cues", () => {
    const schedule = createCertifiedSchedule(profile);
    const original = schedule.admit("kiosk", 2000, initial)!;
    const cues: [number, string][] = [];
    const output = (cue: { approachRevision: number; kind: string }) => {
      cues.push([cue.approachRevision, cue.kind]);
      return true;
    };
    const publishPair = () => {
      schedule.publish(schedule.nextBoundary(), output);
      const opening = schedule.nextBoundary();
      schedule.publish(opening, output);
      return opening;
    };
    const opened = publishPair();
    const speed = profile.speedDegreesPerMs[0];
    let activeMs = opened;
    for (let revision = 1; revision <= 2; revision++) {
      const state = { ...initial, activeMs, ordinaryMs: opened, angle: activeMs * speed, ordinaryAngle: opened * speed, excludedUntil: activeMs };
      const renewal = schedule.renew(original.id, state);
      expect(renewal).not.toBeNull();
      expect(schedule.encounters()[0]).toMatchObject({ id: original.id, approachRevision: revision });
      const window = schedule.encounters()[0].certificate.window!;
      expect(window.closeMs - window.openMs).toBe(100);
      expect(schedule.pacing()).toHaveLength(1);
      expect(schedule.pacing()[0].ordinaryMs).toBe(opened);
      activeMs = publishPair();
      expect(activeMs).toBe(renewal!.excludedUntil);
    }
    expect(cues).toEqual([[0, "warning"], [0, "opening"], [1, "warning"], [1, "opening"], [2, "warning"], [2, "opening"]]);
  });

  it("publishes one no-action near cue at angular passage after its early warning", () => {
    const clock = { ...initial, tierFloor: 4 };
    const schedule = createCertifiedSchedule(profile);
    const approach = schedule.admit("mid-aircraft", 3000, clock)!;
    const publications: { kind: string; atMs: number }[] = [];
    const output = (cue: { kind: string; atMs: number }) => {
      publications.push({ kind: cue.kind, atMs: cue.atMs });
      return true;
    };

    expect(approach.certificate.window).toBeNull();
    expect(approach.certificate.angularPassageStartMs).not.toBeNull();
    const warningAt = schedule.nextBoundary();
    expect(schedule.publish(warningAt, output)).toBe(true);
    expect(publications).toEqual([{ kind: "warning", atMs: warningAt }]);

    const passageAt = approach.certificate.angularPassageStartMs!;
    expect(schedule.nextBoundary()).toBe(passageAt);
    expect(passageAt - warningAt).toBeGreaterThanOrEqual(200);
    expect(schedule.publish(passageAt, output)).toBe(true);
    expect(publications).toEqual([
      { kind: "warning", atMs: warningAt },
      { kind: "near", atMs: passageAt },
    ]);
  });

  it("keeps jump encounters to a single opening cue instead of duplicating a near alert", () => {
    const schedule = createCertifiedSchedule(profile);
    const approach = schedule.admit("kiosk", 2000, initial)!;
    const publications: string[] = [];
    const output = (cue: { kind: string }) => {
      publications.push(cue.kind);
      return true;
    };

    schedule.publish(approach.warningAtMs, output);
    schedule.publish(approach.certificate.window!.openMs, output);

    expect(publications).toEqual(["warning", "opening"]);
  });

  it("retains a promised route on a tier change and rejects late candidates without modifying it", () => {
    const schedule = createCertifiedSchedule(profile);
    const original = schedule.admit("kiosk", 11200, { ...initial, activeMs: 9200, ordinaryMs: 9200, angle: 662.4, ordinaryAngle: 662.4 })!;
    expect(original.certificate.speedPath[1].startsAtMs).toBe(10000);
    schedule.publish(schedule.nextBoundary(), () => true);
    expect(schedule.admit("kiosk", 10120, { ...initial, activeMs: 10000, ordinaryMs: 10000, angle: 720, ordinaryAngle: 720 })).toBeNull();
    expect(schedule.encounters()[0].certificate).toEqual(original.certificate);
  });

  it("rolls back an otherwise eligible renewal when the shared separation gate rejects", () => {
    const schedule = createCertifiedSchedule(profile, { cadence: true, initialTier: 1 });
    const original = schedule.admitAtTravel("kiosk", 160, initial)!;
    schedule.publish(schedule.nextBoundary(), () => true);
    const activeMs = original.certificate.window!.openMs;
    const angle = activeMs * profile.speedDegreesPerMs[0];
    const clock = { ...initial, activeMs, ordinaryMs: activeMs, angle, ordinaryAngle: angle };
    const snapshot = () => ({
      encounters: schedule.encounters(), pacing: schedule.pacing(),
      boundary: schedule.nextBoundary(), cadence: schedule.getCadenceState(),
    });
    const before = structuredClone(snapshot());
    const gate = separation.hasSeparatedObstacles;
    const blockingPair = ["a", "b"].map((id) =>
      separationPlacement(id, "high-aircraft", 0, -0.016, activeMs, activeMs + 100));
    const check = vi.spyOn(separation, "hasSeparatedObstacles")
      .mockImplementationOnce((solids, now, padding) => gate([...solids, ...blockingPair], now, padding));
    try {
      expect(schedule.renew(original.id, clock)).toBeNull();
      expect(check).toHaveBeenCalledOnce();
      expect(snapshot()).toEqual(before);
    } finally {
      check.mockRestore();
    }
    expect(schedule.renew(original.id, clock)).not.toBeNull();
    expect(schedule.encounters()[0]).toMatchObject({ id: original.id, approachRevision: 1 });
  });

  it("uses retained tier-four anchors to reject excess tier-five density", () => {
    const schedule = createCertifiedSchedule(profile);
    const base = { ...initial, activeMs: 66000, ordinaryMs: 66000, angle: 6000, ordinaryAngle: 6000 };
    expect(schedule.admit("kiosk-high", 68200, base)).not.toBeNull();
    expect(schedule.admit("kiosk-high", 69500, base)).not.toBeNull();
    while (schedule.nextBoundary() < 70000) schedule.publish(schedule.nextBoundary(), () => true);
    const at = { ...base, activeMs: 70000, ordinaryMs: 70000, angle: 6250.56, ordinaryAngle: 6250.56 };
    schedule.clearPassed(at);
    expect(schedule.encounters()).toHaveLength(0);
    const retained = schedule.pacing();
    expect(retained.map(({ solidCount }) => solidCount)).toEqual([2, 2]);
    expect(schedule.admit("kiosk-high", 70600, at)).toBeNull();
    expect(schedule.pacing()).toEqual(retained);
    expect(schedule.admit("kiosk-high", 80000, at)).not.toBeNull();
  });

  it("defers a too-close tier-five admission without changing the warned tier-four approach", () => {
    const schedule = createCertifiedSchedule(profile);
    const base = { ...initial, activeMs: 69000, ordinaryMs: 69000, angle: 6000, ordinaryAngle: 6000 };
    const original = schedule.admit("kiosk", 70130, base)!;
    expect(original.certificate.orderAnchorMs).toBeLessThan(70000);
    schedule.publish(schedule.nextBoundary(), () => true);
    schedule.publish(schedule.nextBoundary(), () => true);
    const at = { ...base, activeMs: 70000, ordinaryMs: 70000, angle: 6104.4, ordinaryAngle: 6104.4 };
    const promised = schedule.encounters();
    expect(schedule.admit("kiosk", 70890, at)).toBeNull();
    expect(schedule.encounters()).toEqual(promised);
    expect(schedule.admit("kiosk", 71200, at)).not.toBeNull();
    expect(schedule.encounters()[0]).toEqual(promised[0]);
  });
});
