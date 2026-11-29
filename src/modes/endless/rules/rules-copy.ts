import { OBSTACLE_CATALOG } from "./obstacle-catalog";
import { SIMPLIFIED_PROFILE, STANDARD_PROFILE } from "./profiles";

export const difficultyLabel = (difficulty: "standard" | "simplified") => difficulty === "standard" ? "Standard" : "Simplified";

export const obstacleRules = Object.values(OBSTACLE_CATALOG).map(({ name, action }) => ({
  name,
  response: action ? [STANDARD_PROFILE, SIMPLIFIED_PROFILE].map(({ id, responseTimeScale }) => {
    const { minMs, maxMs } = action.hold;
    const duration = `${(minMs * responseTimeScale / 1000).toFixed(3)}-${(maxMs * responseTimeScale / 1000).toFixed(3)} seconds`;
    return `${difficultyLabel(id)}: ${duration}`;
  }).join("; ") : "Stay on the track. Do not press Jump.",
}));
