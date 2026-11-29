import type { ObstaclePatternId } from "../types/endless";
import { getPattern } from "./encounters";
import { BALL_RADIUS, TRACK_INNER_RADIUS, createPlayfieldGeometry as projectPlayfield, obstacleAngularReach as angularReach, pointAt } from "@/game/geometry/playfield-geometry";
import type { EvaluatedSolid, PlayfieldGeometry as SharedGeometry, PlayfieldGeometryOptions as SharedOptions, Point } from "@/game/types/simulation";

export { BALL_RADIUS, TRACK_WIDTH, TRACK_INNER_RADIUS, TRACK_CENTER_RADIUS, ballCenter, fitPlayfield, projectPoint } from "@/game/geometry/playfield-geometry";

export interface PlayfieldGeometryOptions extends Omit<SharedOptions, "solid"> {
  barrier?: {
    patternId: ObstaclePatternId;
    trackAngle: number;
    clearanceInTrackRadii?: number;
  };
}

export interface BarrierFootprint {
  patternId: ObstaclePatternId;
  innerRadius: number;
  points: Point[];
}

export interface PlayfieldGeometry extends Omit<SharedGeometry, "solidFootprint"> {
  barrierFootprint: BarrierFootprint | null;
}

export function obstacleOutline(pattern: ObstaclePatternId, angle: number, clearance = getPattern(pattern).clearanceInTrackRadii): Point[] {
  const inner = 1 - clearance + BALL_RADIUS;
  const outer = TRACK_INNER_RADIUS;
  const halfWidth = 0.048;
  const point = (radius: number, tangentOffset: number) => pointAt(angle, radius, tangentOffset);
  if (pattern === "bird") {
    return [point(0.82, -0.084), point(0.875, 0), point(0.82, 0.084), point(0.76, 0.012), point(0.76, -0.012)];
  }
  return pattern === "low-barrier"
    ? [point(outer, -halfWidth), point(outer, halfWidth), point(inner, 0)]
    : [point(outer, -halfWidth), point(outer, halfWidth), point(inner, halfWidth * 0.8), point(inner, -halfWidth * 0.8)];
}

export function obstacleAngularReach(pattern: ObstaclePatternId): number {
  return angularReach(obstacleOutline(pattern, 0));
}

export function evaluateObstacleSolid(barrier: NonNullable<PlayfieldGeometryOptions["barrier"]>): EvaluatedSolid<ObstaclePatternId> {
  const clearance = barrier.clearanceInTrackRadii ?? getPattern(barrier.patternId).clearanceInTrackRadii;
  if (!Number.isFinite(barrier.trackAngle) || !Number.isFinite(clearance) || clearance <= 0) {
    throw new RangeError("Barrier angle and clearance must be finite, with positive clearance.");
  }
  return {
    id: barrier.patternId,
    innerRadius: barrier.patternId === "bird" ? 0.76 : 1 - clearance + BALL_RADIUS,
    points: obstacleOutline(barrier.patternId, barrier.trackAngle, clearance),
  };
}

export function createPlayfieldGeometry({ barrier, ...options }: PlayfieldGeometryOptions): PlayfieldGeometry {
  const { solidFootprint, ...geometry } = projectPlayfield({ ...options, solid: barrier && evaluateObstacleSolid(barrier) });
  return {
    ...geometry,
    barrierFootprint: solidFootprint && { patternId: solidFootprint.id, innerRadius: solidFootprint.innerRadius, points: solidFootprint.points },
  };
}
