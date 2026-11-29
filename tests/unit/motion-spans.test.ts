import { describe, expect, it } from "vitest";
import { createRun } from "@/modes/endless/run/run";
import { jumpPose, MAX_ASCENT_MS, MIN_ASCENT_MS } from "@/game/motion/motion-spans";
import type { MotionSpan } from "@/game/types/simulation";
import { obstacleAngularReach } from "@/modes/endless/rules/legacy-obstacle-geometry";

function trackedRun() {
  const run = createRun();
  const spans: MotionSpan[] = [];
  run.subscribeMotion((span) => spans.push(span));
  run.start();
  return { run, spans };
}

describe("authoritative motion spans", () => {
  it("keeps an intermediate release strictly between tap and maximum hold", () => {
    function apexForHold(holdMs: number) {
      const { run, spans } = trackedRun();
      run.inputDown();
      run.update(holdMs);
      run.inputUp();
      run.update(1000);
      const apex = spans.find((span) => span.phase === "descending")!;
      return { time: apex.startMs, height: apex.startOffset };
    }

    const tap = apexForHold(0);
    const intermediate = apexForHold((MIN_ASCENT_MS + MAX_ASCENT_MS) / 2);
    const maximum = apexForHold(MAX_ASCENT_MS);
    expect(tap.time).toBe(MIN_ASCENT_MS);
    expect(maximum.time).toBe(MAX_ASCENT_MS);
    expect(intermediate.time).toBeGreaterThan(tap.time);
    expect(intermediate.time).toBeLessThan(maximum.time);
    expect(intermediate.height).toBeGreaterThan(tap.height);
    expect(intermediate.height).toBeLessThan(maximum.height);
  });

  it("raises the held apex and shortens the descent from the previous apex", () => {
    const jump = { startedAt: 0, ascentMs: MAX_ASCENT_MS };
    const apex = jumpPose(MAX_ASCENT_MS, jump);
    const descentSample = jumpPose(MAX_ASCENT_MS + 1, jump);
    const descentRate = apex.offset - descentSample.offset;
    expect(apex.offset).toBeGreaterThanOrEqual(0.368 * 1.1);
    expect(0.368 / descentRate).toBeLessThanOrEqual(460 * 0.9);
    expect(apex.boundary).toBeLessThanOrEqual(920);
    expect(jumpPose(apex.boundary, jump).offset).toBe(0);
  });

  it.each([[false, MIN_ASCENT_MS], [true, MAX_ASCENT_MS]] as const)(
    "splits takeoff, apex and landing exactly across frame partitions (held: %s)",
    (held, ascent) => {
      function replay(frames: number[]) {
        const { run, spans } = trackedRun();
        run.update(37.25);
        run.inputDown();
        if (!held) run.inputUp();
        for (const frame of frames) run.update(frame);
        const sample = (at: number) => spans.find((s) => s.startMs <= at && at < s.endMs)!;
        const apex = 37.25 + ascent;
        const landing = jumpPose(apex, { startedAt: 37.25, ascentMs: ascent }).boundary;
        expect(sample(37.249).phase).toBe("grounded");
        expect(sample(37.25).phase).toBe("ascending");
        expect(sample(apex).phase).toBe("descending");
        expect(sample(apex).startMs).toBe(apex);
        expect(sample(apex).startOffset).toBeCloseTo(ascent * 0.0008, 12);
        expect(sample(landing).phase).toBe("grounded");
        expect(sample(landing).startMs).toBe(landing);
        expect(sample(landing).startOffset).toBe(0);
        for (const [i, span] of spans.entries()) {
          expect(span.endMs).toBeGreaterThan(span.startMs);
          expect(span.endAngle).toBeGreaterThan(span.startAngle);
          if (i > 0) expect(span.startAngle).toBeCloseTo(spans[i - 1].endAngle, 12);
        }
        return [run.getPlayerAngle(), run.getPlayerRadialOffset(), run.getSnapshot()];
      }
      expect(replay([111.4, 279.8, 483.6, 732.9, 1000])).toEqual(replay([1000]));
    },
  );

  it("releases a paused jump without advancing its pose or committing spans", () => {
    const { run, spans } = trackedRun();
    run.inputDown();
    run.update(302.25);
    run.pause("hidden");
    const count = spans.length;
    run.update(8000);
    expect(spans).toHaveLength(count);
    run.resume();
    run.update(420);
    expect(spans[count]).toMatchObject({ startMs: 302.25, phase: "descending" });
    expect(run.getPlayerRadialOffset()).toBe(0);
    expect(run.getSnapshot().activeElapsedMs).toBe(722.25);
  });

  it("splits exactly where eligibility resumes after an assisted approach", () => {
    const { run, spans } = trackedRun();
    run.update(5671.25);
    const originalCenter = run.getNextEncounter()!.centerAtActiveMs;
    run.pause("manual");
    run.resume(true);
    const boundary = 5671.25 + run.getNextEncounter()!.centerAtActiveMs - originalCenter;
    run.update(boundary - 5671.25 + 32.7);
    expect(spans.find((s) => s.endMs === boundary)?.scoringEligible).toBe(false);
    expect(spans.find((s) => s.startMs === boundary)?.scoringEligible).toBe(true);
    expect(run.getSnapshot().survivalPoints).toBe(57);
  });

  it("uses the old speed through the tier checkpoint and the new speed after it", () => {
    const { run, spans } = trackedRun();
    for (const center of [6000, 12000]) {
      run.update(center - 237.25);
      run.inputDown();
      run.inputUp();
      run.update(center + 160);
    }
    const checkpoint = 12000 + obstacleAngularReach("low-barrier") / 0.072;
    const oldTier = spans.find((s) => Math.abs(s.endMs - checkpoint) < 1e-8)!;
    const newTier = spans.find((s) => Math.abs(s.startMs - checkpoint) < 1e-8)!;
    expect(oldTier.tier).toBe(1);
    expect(newTier.tier).toBe(2);
    expect(newTier.startAngle).toBeCloseTo(checkpoint * 0.072, 10);
    expect(run.getPlayerAngle()).toBeCloseTo((checkpoint * 0.072 + (12160 - checkpoint) * 0.0828) % 360, 10);
  });
});
