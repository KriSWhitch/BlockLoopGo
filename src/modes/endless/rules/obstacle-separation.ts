import { sweptSeparation } from "@/game/geometry/swept-separation";
import type { ScheduledObstacle } from "../types/endless";
import { evaluatePlacedObstacle, OBSTACLE_CATALOG } from "./obstacle-catalog";

type Placement = Pick<ScheduledObstacle, "id" | "variant" | "angle" | "referenceMs" | "degreesPerMs" |
  "visibleFromMs" | "visibleUntilMs">;

const maxRadius = (solid: Placement) => Math.max(...OBSTACLE_CATALOG[solid.variant].points.map(({ x, y }) => Math.hypot(x, y)));

export function obstaclePairSeparation(a: Placement, b: Placement, now: number, padding: number) {
  return sweptSeparation(
    { pointsAt: (t) => evaluatePlacedObstacle(a, t).points, degreesPerMs: a.degreesPerMs, maxRadius: maxRadius(a) },
    { pointsAt: (t) => evaluatePlacedObstacle(b, t).points, degreesPerMs: b.degreesPerMs, maxRadius: maxRadius(b) },
    Math.max(now, a.visibleFromMs, b.visibleFromMs), Math.min(a.visibleUntilMs, b.visibleUntilMs), 2 * padding,
  );
}

export function hasSeparatedObstacles(solids: readonly Placement[], now: number, padding: number) {
  const seen = new Set<string>();
  for (const [index, solid] of solids.entries()) {
    if (seen.has(solid.id) || ![solid.angle, solid.referenceMs, solid.degreesPerMs, solid.visibleFromMs,
      solid.visibleUntilMs].every(Number.isFinite) || solid.visibleFromMs >= solid.visibleUntilMs) return false;
    seen.add(solid.id);
    for (let previous = 0; previous < index; previous++) {
      if (obstaclePairSeparation(solids[previous], solid, now, padding) !== "separated") return false;
    }
  }
  return true;
}
