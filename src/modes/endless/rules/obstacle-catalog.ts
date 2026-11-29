import { pointAt, TRACK_INNER_RADIUS } from "@/game/geometry/playfield-geometry";
import type { EvaluatedSolid, JumpHoldBand, Point } from "@/game/types/simulation";
import type { ObstacleVariantId, PlacedObstacle } from "../types/endless";

type Variant = {
  name: string;
  family: "building" | "aircraft";
  points: readonly Point[];
  rate: readonly [min: number, max: number];
  action: { hold: JumpHoldBand; startLeadMs: readonly [earliest: number, latest: number] } | null;
};

const points = (...vertices: [number, number][]): Point[] => vertices.map(([x, y]) => ({ x, y }));
const craft = (radius: number) => points(
  [radius + 0.045, 0], [radius + 0.014, 0.045], [radius, 0.028],
  [radius + 0.009, 0], [radius, -0.028], [radius + 0.014, -0.045],
);
const base = TRACK_INNER_RADIUS;

export const OBSTACLE_CATALOG = {
  kiosk: {
    name: "Kiosk", family: "building", rate: [0, 0],
    points: points([base, -0.025], [base, 0.025], [0.986, 0.025], [0.986, -0.025]),
    action: { hold: { minMs: 240, maxMs: 250 }, startLeadMs: [280, 180] },
  },
  tower: {
    name: "Tower", family: "building", rate: [0, 0],
    points: points([0.888, -0.015], [0.888, 0.015], [0.94, 0.015], [0.94, 0.029],
      [base, 0.029], [base, -0.029], [0.94, -0.029], [0.94, -0.015]),
    action: { hold: { minMs: 343, maxMs: 361 }, startLeadMs: [389, 289] },
  },
  spire: {
    name: "Spire", family: "building", rate: [0, 0],
    points: points([base, -0.033], [base, 0.033], [0.94, 0.026], [0.765, 0], [0.94, -0.026]),
    action: { hold: { minMs: 494, maxMs: 508 }, startLeadMs: [531, 431] },
  },
  "low-aircraft": {
    name: "Low Aircraft", family: "aircraft", rate: [-0.022, -0.0032], points: craft(0.935),
    action: { hold: { minMs: 251, maxMs: 271 }, startLeadMs: [286, 186] },
  },
  "mid-aircraft": {
    name: "Mid Aircraft", family: "aircraft", rate: [-0.022, -0.0032], points: craft(0.801), action: null,
  },
  "high-aircraft": {
    name: "High Aircraft", family: "aircraft", rate: [-0.022, -0.0032], points: craft(0.625), action: null,
  },
} as const satisfies Record<ObstacleVariantId, Variant>;

export function placeObstacle(id: string, variant: ObstacleVariantId, angle: number, referenceMs: number, degreesPerMs: number): PlacedObstacle {
  const [min, max] = OBSTACLE_CATALOG[variant].rate;
  if (![angle, referenceMs, degreesPerMs].every(Number.isFinite) || degreesPerMs < min || degreesPerMs > max) {
    throw new RangeError(`Invalid placement for ${variant}: ${id}`);
  }
  return { id, variant, angle, referenceMs, degreesPerMs };
}

export function obstacleAngleAt(solid: PlacedObstacle, activeMs: number): number {
  return solid.angle + (activeMs - solid.referenceMs) * solid.degreesPerMs;
}

export function evaluatePlacedObstacle(solid: PlacedObstacle, activeMs: number): EvaluatedSolid {
  const { points } = OBSTACLE_CATALOG[solid.variant];
  const angle = obstacleAngleAt(solid, activeMs);
  return { id: solid.id, innerRadius: Math.min(...points.map(({ x }) => x)), points: points.map(({ x, y }) => pointAt(angle, x, y)) };
}
