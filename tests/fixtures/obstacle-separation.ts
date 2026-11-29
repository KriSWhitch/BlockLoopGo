import { placeObstacle } from "@/modes/endless/rules/obstacle-catalog";
import type { ObstacleVariantId } from "@/modes/endless/types/endless";

export function separationPlacement(
  id: string, variant: ObstacleVariantId, angle: number, degreesPerMs = 0, from = 0, until = 1000,
) {
  return { ...placeObstacle(id, variant, angle, 0, degreesPerMs), visibleFromMs: from, visibleUntilMs: until };
}

export const crossingAircraft = [
  separationPlacement("lead", "high-aircraft", 350, -0.0032),
  separationPlacement("following", "high-aircraft", 359.4, -0.022),
] as const;
