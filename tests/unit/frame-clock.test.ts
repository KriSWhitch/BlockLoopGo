import { describe, expect, it } from "vitest";
import { createFrameClock } from "@/game/motion/frame-clock";

describe("frame clock", () => {
  it("starts a new active segment with zero elapsed time", () => {
    const clock = createFrameClock();

    expect(clock.advance(500, true)).toBe(0);
    expect(clock.advance(516, true)).toBe(16);
  });

  it("produces equivalent active progress at different frame cadences", () => {
    const atSixtyHz = createFrameClock();
    const atThirtyHz = createFrameClock();
    let fastElapsed = 0;
    let slowElapsed = 0;

    for (let frame = 0; frame <= 60; frame++) {
      fastElapsed = atSixtyHz.advance(frame * (1000 / 60), true);
    }
    for (let frame = 0; frame <= 30; frame++) {
      slowElapsed = atThirtyHz.advance(frame * (1000 / 30), true);
    }

    expect(fastElapsed).toBeCloseTo(1000, 8);
    expect(slowElapsed).toBeCloseTo(1000, 8);
  });

  it("does not accrue paused or hidden time", () => {
    const clock = createFrameClock();

    clock.advance(100, true);
    expect(clock.advance(110, true)).toBe(10);
    expect(clock.advance(10_000, false)).toBe(0);
    expect(clock.advance(20_000, true)).toBe(0);
    expect(clock.advance(20_025, true)).toBe(25);
  });

  it("limits active-time catch-up after a delayed frame to preserve render lead", () => {
    const clock = createFrameClock();

    expect(clock.advance(100, true)).toBe(0);
    expect(clock.advance(1_100, true, 50)).toBe(50);
    expect(clock.advance(1_116, true, 50)).toBe(66);
  });

  it("rebases on resume and restart without carrying old frame timestamps", () => {
    const clock = createFrameClock();

    expect(clock.advance(100, true)).toBe(0);
    expect(clock.advance(500, true)).toBe(400);
    clock.advance(500, false);
    expect(clock.advance(1_500, true)).toBe(0);
    expect(clock.advance(1_520, true)).toBe(20);
    clock.advance(1_520, false);
    expect(clock.advance(5, true)).toBe(0);
    expect(clock.advance(15, true)).toBe(10);
  });

  it("rejects non-finite frame timestamps", () => {
    const clock = createFrameClock();

    expect(() => clock.advance(Number.NaN, true)).toThrow(RangeError);
  });
});
