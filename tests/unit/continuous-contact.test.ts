import { describe, expect, it } from "vitest";
import { combineConfirmedContacts, findContact, findMovingContact, CONTACT_EPSILON, penetrationAt, strictlyBeforeContact } from "@/game/collision/continuous-contact";
import { nextMotionSpan } from "@/game/motion/motion-spans";
import { obstacleOutline } from "@/modes/endless/rules/legacy-obstacle-geometry";
import { evaluatePlacedObstacle, placeObstacle } from "@/modes/endless/rules/obstacle-catalog";
import type { MotionSpan } from "@/game/types/simulation";

describe("continuous contact against the rendered outline", () => {
  for (const [pattern, clearance] of [["low-barrier", 0.064], ["tall-barrier", 0.2]] as const) {
    it.each([0, 90, 180, 270, 359.999])(`${pattern} tests edge or vertex contact at %s degrees`, (angle) => {
      const polygon = obstacleOutline(pattern, angle);
      for (const offset of [-2, 0, 0.5, 1, 2]) {
        expect(penetrationAt(angle, clearance - offset * CONTACT_EPSILON, polygon)).toBeCloseTo(offset * CONTACT_EPSILON, 12);
      }
      for (const degreesPerMs of [0.072, 0.1152]) {
        const span: MotionSpan = {
          startMs: 0, endMs: 10, startAngle: angle - 5 * degreesPerMs, endAngle: angle + 5 * degreesPerMs,
          phase: "ascending", startOffset: clearance, endOffset: clearance, tier: 1, scoringEligible: true,
        };
        for (const depth of [0, 0.5, 1, 2]) {
          const offset = clearance - depth * CONTACT_EPSILON;
          const probe = { ...span, startOffset: offset, endOffset: offset };
          const whole = findContact(probe, polygon);
          for (const partition of [[0, 10], [0, 2.71, 4.99, 5.26, 10]]) {
            const result = partition.slice(1).map((endMs, index) => {
              const startMs = partition[index];
              return findContact({ ...probe, startMs, endMs,
                startAngle: probe.startAngle + startMs * degreesPerMs,
                endAngle: probe.startAngle + endMs * degreesPerMs }, polygon);
            }).find(Boolean);
            if (depth <= 1) expect(result).toBeUndefined();
            else {
              expect(result).toBeDefined();
              expect(result!.upperMs - result!.lowerMs).toBeLessThanOrEqual(0.01);
              expect(Math.abs(result!.lowerMs - whole!.lowerMs)).toBeLessThanOrEqual(0.01);
            }
          }
        }
      }
    });

    it(`${pattern} hits between clear endpoints`, () => {
      const polygon = obstacleOutline(pattern, 0);
      const span: MotionSpan = {
        startMs: 0, endMs: 100, startAngle: -8, endAngle: 8, phase: "grounded",
        startOffset: 0, endOffset: 0, tier: 1, scoringEligible: true,
      };
      expect(penetrationAt(span.startAngle, 0, polygon)).toBeLessThan(0);
      expect(penetrationAt(span.endAngle, 0, polygon)).toBeLessThan(0);
      expect(findContact(span, polygon)?.upperMs).toBeLessThan(50);
    });
  }
});

it.each([0, 359.8])("agrees with an independent moving-polygon reference near %s degrees", (passageAngle) => {
  const aircraftAt = (radius: number, angle: number) => {
    const radians = angle * Math.PI / 180;
    return [[radius - 0.02, -0.035], [radius + 0.02, -0.035], [radius + 0.02, 0.035], [radius - 0.02, 0.035]]
      .map(([radial, tangent]) => ({
        x: radial * Math.cos(radians) - tangent * Math.sin(radians),
        y: radial * Math.sin(radians) + tangent * Math.cos(radians),
      }));
  };
  const playerAngle = (ms: number) => passageAngle - 6 + 0.09 * ms;
  const aircraftAngle = (ms: number) => passageAngle + 6 - 0.0216 * ms;
  const relativeAngle = (ms: number) => playerAngle(ms) - aircraftAngle(ms);
  const offset = (ms: number) => 0.18 + 0.0004 * ms;
  function sweep(radius: number, bounds: number[], grounded = false) {
    return bounds.slice(1).map((endMs, index) => {
      const startMs = bounds[index];
      return findContact({
        startMs, endMs, startAngle: relativeAngle(startMs), endAngle: relativeAngle(endMs),
        phase: grounded ? "grounded" : "ascending", tier: 3, scoringEligible: grounded,
        startOffset: grounded ? 0 : offset(startMs), endOffset: grounded ? 0 : offset(endMs),
      }, aircraftAt(radius, 0));
    }).find(Boolean);
  }

  const end = 220;
  const mid = 0.78;
  const high = 0.63;
  const reference = (timeMs: number) => penetrationAt(playerAngle(timeMs), offset(timeMs), aircraftAt(mid, aircraftAngle(timeMs)));
  expect(reference(0)).toBeLessThan(0);
  expect(reference(end)).toBeLessThan(0);
  const firstDeepSample = Array.from({ length: end * 100 + 1 }, (_, index) => index / 100)
    .find((timeMs) => reference(timeMs) > CONTACT_EPSILON)!;
  expect(firstDeepSample).toBeGreaterThan(0);
  for (const bounds of [[0, end], [0, 13.5, 65.2, 103.7, 147.1, end]]) {
    const hit = sweep(mid, bounds)!;
    expect(hit.upperMs - hit.lowerMs).toBeLessThanOrEqual(0.01);
    expect(hit.lowerMs).toBeLessThanOrEqual(firstDeepSample);
    expect(hit.upperMs).toBeGreaterThanOrEqual(firstDeepSample - 0.01);
    expect(sweep(high, bounds)).toBeUndefined();
    expect(sweep(mid, bounds, true)).toBeUndefined();
    expect(sweep(high, bounds, true)).toBeUndefined();
  }
});

it("uses the earliest possible bound across all confirmed contacts, regardless of iteration order", () => {
  const contacts = [
    { lowerMs: 100, upperMs: 100.009, confirmedAtMs: 100.009 },
    { lowerMs: 100.003, upperMs: 100.007, confirmedAtMs: 100.007 },
  ];
  for (const order of [contacts, [...contacts].reverse()]) {
    const bracket = combineConfirmedContacts(order)!;
    expect(bracket).toEqual({ lowerMs: 100, upperMs: 100.007, confirmedAtMs: 100.007 });
    expect(strictlyBeforeContact(99.999, bracket.lowerMs)).toBe(true);
    for (const at of [100, 100.002, 100.007]) expect(strictlyBeforeContact(at, bracket.lowerMs)).toBe(false);
  }
});

it.each([85, 360])("uses the same moving solid for grounded and matched-jump passes at %s degrees", (angle) => {
  const rate = -0.016;
  const mid = placeObstacle("mid", "mid-aircraft", angle, 300, rate);
  const high = placeObstacle("high", "high-aircraft", angle, 300, rate);
  const angleAt = (ms: number) => angle + 0.1152 * (ms - 300);
  const jump = { startedAt: 60, ascentMs: 260 };

  function sweep(solid: typeof mid, boundaries: number[], trajectory: typeof jump | null) {
    let start = 205;
    for (const boundary of boundaries) {
      while (start < boundary) {
        const span = nextMotionSpan(start, boundary, trajectory, angleAt, 5, 0);
        const hit = findMovingContact(span, evaluatePlacedObstacle(solid, start).points, rate);
        if (hit) return hit;
        start = span.endMs;
      }
    }
    return null;
  }

  const whole = sweep(mid, [400], jump)!;
  expect(whole).not.toBeNull();
  for (const bounds of [[400], [245, 271.4, 310.2, 400]]) {
    const split = sweep(mid, bounds, jump)!;
    expect(split.lowerMs).toBeLessThan(300);
    expect(Math.abs(split.lowerMs - whole.lowerMs)).toBeLessThanOrEqual(0.01);
    expect(sweep(high, bounds, jump)).toBeNull();
    expect(sweep(mid, bounds, null)).toBeNull();
    expect(sweep(high, bounds, null)).toBeNull();
  }
});
