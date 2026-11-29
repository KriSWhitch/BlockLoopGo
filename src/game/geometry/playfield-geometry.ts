import type { PlayfieldGeometry, PlayfieldGeometryOptions, Point } from "../types/simulation";

export const BALL_RADIUS = 0.056;
export const TRACK_WIDTH = 0.096;
export const TRACK_INNER_RADIUS = 1 + BALL_RADIUS;
export const TRACK_CENTER_RADIUS = TRACK_INNER_RADIUS + TRACK_WIDTH / 2;
const SOLID_EXTENT_WITH_GUTTER = TRACK_INNER_RADIUS + TRACK_WIDTH + 0.004;
const MAX_TRACK_RADIUS_PX = 275;
const ORIGIN = { x: 0, y: 0 };

export function pointAt(angle: number, radius: number, tangentOffset: number): Point {
  const radians = angle * Math.PI / 180;
  return {
    x: ORIGIN.x + Math.cos(radians) * radius - Math.sin(radians) * tangentOffset,
    y: ORIGIN.y + Math.sin(radians) * radius + Math.cos(radians) * tangentOffset,
  };
}

export function ballCenter(angle: number, offset: number): Point {
  return pointAt(angle, 1 - offset, 0);
}

// Vertex angular extent plus the largest possible angular radius of a touching ball.
export function obstacleAngularReach(points: readonly Point[]): number {
  const inner = Math.min(...points.map(({ x }) => x));
  return (Math.max(...points.map(({ x, y }) => Math.abs(Math.atan2(y, x)))) +
    Math.asin(BALL_RADIUS / (inner - BALL_RADIUS))) * 180 / Math.PI;
}

export function projectPoint(point: Point, center: Point, radius: number): Point {
  return { x: center.x + point.x * radius, y: center.y + point.y * radius };
}

export function fitPlayfield(bounds: PlayfieldGeometry["availableBounds"], solidExtent: number, maxRadius = Infinity) {
  const { left, top, right, bottom } = bounds;
  if (![left, top, right, bottom, solidExtent].every(Number.isFinite) ||
      right <= left || bottom <= top || solidExtent <= 0 ||
      !(maxRadius > 0)) {
    throw new RangeError("Playfield bounds and solid extent must describe a positive area.");
  }
  return {
    center: { x: (left + right) / 2, y: (top + bottom) / 2 },
    trackRadius: Math.min(maxRadius, Math.min(right - left, bottom - top) / (2 * solidExtent)),
  };
}

export function createPlayfieldGeometry<Id extends string>(options: PlayfieldGeometryOptions<Id>): PlayfieldGeometry<Id> {
  const { width, height, playerAngle, radialOffset, solid } = options;
  if (![width, height, playerAngle, radialOffset].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new RangeError("Playfield dimensions and player coordinates must be finite, with positive dimensions.");
  }

  const availableBounds = { left: 0, top: 0, right: width, bottom: height };
  const { center, trackRadius } = fitPlayfield(availableBounds, SOLID_EXTENT_WITH_GUTTER, MAX_TRACK_RADIUS_PX);
  const ballRadius = trackRadius * BALL_RADIUS;
  const playerPosition = projectPoint(ballCenter(playerAngle, radialOffset), center, trackRadius);
  const solidFootprint = solid ? {
    id: solid.id,
    innerRadius: trackRadius * solid.innerRadius,
    points: solid.points.map((point) => projectPoint(point, center, trackRadius)),
  } : null;

  return {
    availableBounds,
    center,
    trackRadius,
    playerPosition,
    ballRadius,
    solidFootprint,
  };
}
