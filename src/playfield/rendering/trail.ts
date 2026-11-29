import { sampleMotion } from "@/game/motion/motion-spans";
import { ballCenter } from "@/game/geometry/playfield-geometry";
import type { MotionSpan } from "@/game/types/simulation";

export const TRAIL_LIFE_MS = 280;
const SAMPLE_MS = 6;

export function trailStrength(now: number, at: number) {
  const fraction = Math.min(1, Math.max(0, 1 - (now - at) / TRAIL_LIFE_MS));
  return fraction * fraction * (3 - 2 * fraction);
}

export function createTrail() {
  const samples: Array<{ at: number; position: ReturnType<typeof ballCenter> }> = [];
  return {
    samples: () => samples as readonly (typeof samples)[number][],
    clear: () => { samples.length = 0; },
    append(span: MotionSpan) {
      const oldest = span.endMs - TRAIL_LIFE_MS;
      while (samples.length && samples[0].at <= oldest) samples.shift();
      const start = Math.max(span.startMs, oldest, (samples.at(-1)?.at ?? -SAMPLE_MS) + SAMPLE_MS);
      for (let at = Math.ceil(start / SAMPLE_MS) * SAMPLE_MS; at <= span.endMs; at += SAMPLE_MS) {
        const { angle, offset } = sampleMotion(span, at);
        samples.push({ at, position: ballCenter(angle, offset) });
      }
    },
  };
}
