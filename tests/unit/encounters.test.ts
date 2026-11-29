import { describe, expect, it } from "vitest";
import { checkTierFivePacing, createEncounterQueue, getPattern, getTier, getTierConfig } from "@/modes/endless/rules/encounters";
import type { PlacedEncounter } from "@/modes/endless/types/endless";
import { obstacleAngularReach } from "@/modes/endless/rules/legacy-obstacle-geometry";
import { planWarningPublications } from "@/modes/endless/rules/cues";
import { STANDARD_PROFILE } from "@/modes/endless/rules/profiles";

it("keeps anchor order when a later encounter has an earlier deadline", () => {
  const first = { orderAnchorMs: 900, creationSequence: 4, warningDeadlineMs: 850, warningEligibleMs: 600 };
  const second = { orderAnchorMs: 1000, creationSequence: 3, warningDeadlineMs: 800, warningEligibleMs: 700 };
  expect(planWarningPublications([second, first], 550)?.map(({ creationSequence, publishAtMs }) => [creationSequence, publishAtMs]))
    .toEqual([[4, 800], [3, 800]]);
  expect(planWarningPublications([second, { ...first, warningEligibleMs: 801 }], 550)).toBeNull();
  expect(planWarningPublications([second, first], 801)).toBeNull();
  expect(planWarningPublications([second, { ...first, orderAnchorMs: 1000 }], 550)?.map(({ creationSequence }) => creationSequence))
    .toEqual([3, 4]);
});

describe("tier-five candidate pacing with retained history", () => {
  const history = { id: 1, ordinaryAngle: 340, ordinaryMs: 3000, solidCount: 2 };
  const promised = { id: 2, ordinaryAngle: 510, ordinaryMs: 4600, solidCount: 2 };
  const candidate = { id: 3, ordinaryAngle: 699, ordinaryMs: 6200, solidCount: 1 };

  it("counts compounds and retained history in a half-open rolling lap across the seam", () => {
    expect(checkTierFivePacing(STANDARD_PROFILE, [history, promised], [candidate])).toBe("density");
    expect(checkTierFivePacing(STANDARD_PROFILE, [history, promised], [{ ...candidate, ordinaryAngle: 700 }])).toBeNull();
    expect(checkTierFivePacing(STANDARD_PROFILE, [promised], [candidate])).toBeNull();
  });

  it("rejects a renewal whose ordinary gap shrinks, and replaces the target without counting it twice", () => {
    const isolated = { ...promised, solidCount: 1 };
    const neighbors = [history, isolated];
    expect(checkTierFivePacing(STANDARD_PROFILE, neighbors, [{ ...isolated, ordinaryAngle: 425, ordinaryMs: 3899 }]))
      .toBe("spacing");
    expect(checkTierFivePacing(STANDARD_PROFILE, neighbors, [{ ...isolated, ordinaryAngle: 426, ordinaryMs: 3900 }]))
      .toBeNull();
    expect(neighbors).toEqual([history, isolated]);
    expect(checkTierFivePacing(STANDARD_PROFILE, [history, promised], [promised])).toBeNull();
  });
});

describe("bounded angular encounters", () => {
  it("preserves the five survival tiers", () => {
    expect([0, 100, 250, 450, 700, 100_000].map(getTier)).toEqual([1, 2, 3, 4, 5, 5]);
    expect([1, 2, 3, 4, 5].map((tier) => getTierConfig(tier).turnsPerSecond)).toEqual([0.2, 0.23, 0.26, 0.29, 0.32]);
  });

  it.each([[1, 1], [2, 2], [3, 2], [4, 3], [5, 3]])(
    "meets the tier %i cap of %i while mixing response families",
    (tier, cap) => {
      const queue = createEncounterQueue();
      const speed = getTierConfig(tier).turnsPerSecond * 360 / 1000;
      const passed: PlacedEncounter[] = [];
      let peak = 0;
      for (let angle = 0; angle <= 6000; angle++) {
        while (queue.pending[0] && angle >= queue.pending[0].centerAngle + obstacleAngularReach(queue.pending[0].patternId)) {
          passed.push(queue.pending.shift()!);
        }
        queue.fill(angle, angle / speed, tier);
        const visible = queue.pending.filter((obstacle) => angle >= obstacle.centerAngle - obstacle.leadDegrees);
        peak = Math.max(peak, visible.length);
      }
      expect(peak).toBe(cap);
      const responses = passed.map((encounter) => getPattern(encounter.patternId).requiredResponse);
      expect(new Set(responses)).toEqual(tier === 1 ? new Set(["tap"]) : new Set(["tap", "hold", "stay-grounded"]));
      expect(passed.every((obstacle) => obstacle.trackAngle >= 0 && obstacle.trackAngle < 360)).toBe(true);
      if (tier > 1) {
        const family = (obstacle: PlacedEncounter) => obstacle.patternId === "bird" ? "grounded" : "jump";
        for (let index = 2; index < passed.length; index++) {
          expect(new Set(passed.slice(index - 2, index + 1).map(family)).size).toBe(2);
          expect(passed[index].centerAngle - passed[index - 2].centerAngle).toBeLessThan(360);
        }
      }
    },
  );

  it("reprojects times at a tier boundary without moving or replacing any placed obstacles", () => {
    const queue = createEncounterQueue();
    queue.fill(0, 0, 3);
    queue.fill(500, 500 / 0.0936, 3);
    const before = queue.pending.map(({ id, centerAngle, centerAtActiveMs }) => ({ id, centerAngle, centerAtActiveMs }));
    queue.fill(500, 500 / 0.0936, 4);
    for (const prior of before) {
      const current = queue.pending.find(({ id }) => id === prior.id)!;
      expect(current.centerAngle).toBe(prior.centerAngle);
      expect(current.centerAtActiveMs).not.toBe(prior.centerAtActiveMs);
    }
  });
});
