import type { JumpMotion, JumpTrajectory, MotionPhase, MotionSpan } from "../types/simulation";

export const MIN_ASCENT_MS = 240;
export const MAX_ASCENT_MS = 508;
export const DEFAULT_JUMP_MOTION: JumpMotion = { ascentRate: 0.0008, descentRate: 0.00105 };

export function jumpLandingAge(ascentMs: number, motion = DEFAULT_JUMP_MOTION): number {
  return ascentMs + ascentMs * motion.ascentRate / motion.descentRate;
}

export function jumpPose(at: number, jump: JumpTrajectory | null): { phase: MotionPhase; offset: number; boundary: number } {
  if (jump && at >= jump.startedAt) {
    const { ascentRate, descentRate } = jump.motion ?? DEFAULT_JUMP_MOTION;
    const apex = jump.startedAt + jump.ascentMs;
    const height = jump.ascentMs * ascentRate;
    const landing = jump.startedAt + jumpLandingAge(jump.ascentMs, jump.motion);
    if (at < apex) return { phase: "ascending", offset: (at - jump.startedAt) * ascentRate, boundary: apex };
    if (at < landing) return { phase: "descending", offset: Math.max(0, height - (at - apex) * descentRate), boundary: landing };
  }
  return { phase: "grounded", offset: 0, boundary: jump && at < jump.startedAt ? jump.startedAt : Infinity };
}

export function nextMotionSpan(startMs: number, limitMs: number, jump: JumpTrajectory | null, angleAt: (at: number) => number, tier: number, excludedUntil: number): MotionSpan {
  const { phase, offset, boundary } = jumpPose(startMs, jump);
  const scoringEligible = startMs >= excludedUntil;
  const endMs = Math.min(limitMs, boundary, scoringEligible ? Infinity : excludedUntil);
  return {
    startMs,
    endMs,
    startAngle: angleAt(startMs),
    endAngle: angleAt(endMs),
    phase,
    startOffset: offset,
    endOffset: jumpPose(endMs, jump).offset,
    tier,
    scoringEligible,
  };
}

export function sampleMotion(span: MotionSpan, at: number) {
  const fraction = (at - span.startMs) / (span.endMs - span.startMs);
  return {
    angle: span.startAngle + (span.endAngle - span.startAngle) * fraction,
    offset: span.startOffset + (span.endOffset - span.startOffset) * fraction,
  };
}
