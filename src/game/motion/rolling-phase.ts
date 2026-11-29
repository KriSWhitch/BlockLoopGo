import { BALL_RADIUS } from "../geometry/playfield-geometry";

export function rollingPhase(traveledDegrees: number, reducedMotion = false): number {
  return reducedMotion ? 0 : (traveledDegrees * Math.PI / (180 * BALL_RADIUS)) % (2 * Math.PI);
}
