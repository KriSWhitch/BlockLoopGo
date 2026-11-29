import { expect, it } from "vitest";
import { createPaintCycle } from "@/modes/endless/run/paint-cycle";
import type { MotionSpan } from "@/game/types/simulation";

function span(startAngle: number, endAngle: number, phase: MotionSpan["phase"] = "grounded", scoringEligible = true): MotionSpan {
  return { startAngle, endAngle, startMs: startAngle, endMs: endAngle, phase, scoringEligible, tier: 5, startOffset: 0, endOffset: 0 };
}

it("keeps a jump gap across the seam, completes at the last gap, and paints leftover travel", () => {
  const paint = createPaintCycle();
  paint.advance(span(330, 390));
  paint.advance(span(390, 410, "ascending"));
  paint.advance(span(410, 690));
  expect(paint.intervals()).toEqual([[0, 30], [50, 360]]);
  expect(paint.advance(span(690, 790))).toEqual([{ cycle: 1, atMs: 770, tier: 5 }]);
  expect(paint.intervals()).toEqual([[50, 70]]);
});

it("ignores duplicate, airborne and excluded travel without promoting even small gaps", () => {
  const paint = createPaintCycle();
  paint.advance(span(0, 359.999999));
  paint.advance(span(60, 200));
  paint.advance(span(359.999999, 360, "grounded", false));
  expect(paint.progress()).toBeLessThan(1);
  expect(paint.advance(span(359.999999, 360))).toHaveLength(1);
});

it.each([359.99, 360, 360.002, 360.01, 360.011])("only awards completion provably before a closed bracket (%s)", (completionAt) => {
  for (const partition of [350, 359.988]) {
    const paint = createPaintCycle();
    paint.advance(span(0, partition));
    const motion = span(partition, 360.02);
    // Keep an identical travel speed while shifting the final gap's time.
    const shift = completionAt - 360;
    const bracket = { lowerMs: 360, upperMs: 360.01 };
    const result = paint.advance({ ...motion, startMs: motion.startMs + shift, endMs: motion.endMs + shift }, bracket);
    expect(result).toHaveLength(completionAt < bracket.lowerMs ? 1 : 0);
    if (result.length) expect(paint.intervals()).not.toEqual([[0, 360]]);
    else expect(paint.intervals()[0][1]).toBeCloseTo(720 - completionAt, 9);
  }
});
