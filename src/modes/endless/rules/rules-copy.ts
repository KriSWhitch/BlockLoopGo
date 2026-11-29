export const difficultyLabel = (difficulty: "standard" | "simplified") => difficulty === "standard" ? "Standard" : "Simplified";

export const gameRules = {
  controls: "Move around the track automatically. Jump with Space, click, or tap to avoid obstacles. No input keeps you on the track.",
  objective: "Avoid obstacles to keep playing. Complete a painted lap to score points. A collision ends the run.",
  accessibility: "Need adjustments? Open Settings for accessibility options like pace, contrast, theme, and reduced motion.",
} as const;
