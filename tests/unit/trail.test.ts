import { expect, it } from "vitest";
import { nextMotionSpan } from "@/game/motion/motion-spans";
import { createTrail, trailStrength, TRAIL_LIFE_MS } from "@/playfield/rendering/trail";

it("keeps a bounded partition-independent path with a monotonic taper", () => {
  const angleAt = (at: number) => 0.1 * at;
  const jump = { startedAt: 20, ascentMs: 508 };
  const replay = (step: number) => {
    const trail = createTrail();
    for (let at = jump.startedAt; at < 900;) {
      const span = nextMotionSpan(at, Math.min(900, at + step), jump, angleAt, 1, 0);
      trail.append(span);
      at = span.endMs;
    }
    return trail;
  };
  const trail = replay(7);
  const samples = trail.samples();
  expect(samples.length).toBeLessThan(50);
  expect(samples.at(-1)?.at).toBe(900);
  expect(samples[0].at).toBeGreaterThan(900 - TRAIL_LIFE_MS);
  const coarse = replay(83).samples();
  expect(samples.map(({ at }) => at)).toEqual(coarse.map(({ at }) => at));
  samples.forEach(({ at, position }, index) => {
    expect(position.x).toBeCloseTo(coarse[index].position.x, 12);
    expect(position.y).toBeCloseTo(coarse[index].position.y, 12);
    if (index > 0) expect(trailStrength(900, at)).toBeGreaterThan(trailStrength(900, samples[index - 1].at));
  });
  trail.clear();
  expect(trail.samples()).toEqual([]);
});
import { rollingPhase } from "@/game/motion/rolling-phase";

it("rolls forward in proportion to travel and fixes the reduced-motion mark", () => {
  expect(rollingPhase(0)).toBe(0);
  expect(rollingPhase(5)).toBeGreaterThan(rollingPhase(2));
  expect(rollingPhase(123, true)).toBe(0);
  expect(rollingPhase(36 * 0.056)).toBeCloseTo(Math.PI / 5);
});
