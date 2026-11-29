import type { FrameClock } from "../types/simulation";

export const MAX_ACTIVE_FRAME_DELTA_MS = 50;

export function createFrameClock(): FrameClock {
  let lastTimestamp: number | null = null;
  let elapsed = 0;

  return {
    advance(timestamp, active, maxActiveDeltaMs = Number.POSITIVE_INFINITY) {
      if (!Number.isFinite(timestamp)) {
        throw new RangeError("Frame timestamp must be finite.");
      }
      if (!(maxActiveDeltaMs > 0)) {
        throw new RangeError("Maximum active frame delta must be positive.");
      }

      if (!active) {
        lastTimestamp = null;
        elapsed = 0;
        return 0;
      }

      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
        elapsed = 0;
        return elapsed;
      }

      elapsed += Math.min(maxActiveDeltaMs, Math.max(0, timestamp - lastTimestamp));
      lastTimestamp = timestamp;
      return elapsed;
    },
  };
}
