export interface DifficultyTier {
  level: number;
  scoreThreshold: number;
  turnsPerSecond: number;
  minEncounterSpacingMs: number;
  allowedPatterns: ObstaclePatternId[];
}

export interface ObstaclePattern {
  id: ObstaclePatternId;
  clearanceInTrackRadii: number;
  requiredResponse: JumpResponse;
  warningTextKey: string;
}

export type ObstaclePatternId = "low-barrier" | "tall-barrier";
export type JumpResponse = "tap" | "hold";

export interface ObstacleEncounter {
  patternId: ObstaclePatternId;
  centerAtActiveMs: number;
  trackAngle: number;
  warningIssued: boolean;
  timingMarkerIssued: boolean;
}

// Define all 5 difficulty tiers with their thresholds and rules
const TIERS: DifficultyTier[] = [
  {
    level: 1,
    scoreThreshold: 0,
    turnsPerSecond: 0.2,
    minEncounterSpacingMs: 6000,
    allowedPatterns: ["low-barrier"],
  },
  {
    level: 2,
    scoreThreshold: 100,
    turnsPerSecond: 0.23,
    minEncounterSpacingMs: 5500,
    allowedPatterns: ["low-barrier", "tall-barrier"],
  },
  {
    level: 3,
    scoreThreshold: 250,
    turnsPerSecond: 0.26,
    minEncounterSpacingMs: 5000,
    allowedPatterns: ["low-barrier", "tall-barrier"],
  },
  {
    level: 4,
    scoreThreshold: 450,
    turnsPerSecond: 0.29,
    minEncounterSpacingMs: 4500,
    allowedPatterns: ["low-barrier", "tall-barrier"],
  },
  {
    level: 5,
    scoreThreshold: 700,
    turnsPerSecond: 0.32,
    minEncounterSpacingMs: 4000,
    allowedPatterns: ["low-barrier", "tall-barrier"],
  },
];

const PATTERNS: Record<ObstaclePatternId, ObstaclePattern> = {
  "low-barrier": {
    id: "low-barrier",
    clearanceInTrackRadii: 0.064,
    requiredResponse: "tap",
    warningTextKey: "lowBarrierWarning",
  },
  "tall-barrier": {
    id: "tall-barrier",
    clearanceInTrackRadii: 0.2,
    requiredResponse: "hold",
    warningTextKey: "tallBarrierWarning",
  },
};

export interface EncounterScheduler {
  getNextEncounter(currentActiveMs: number, currentTier: number): ObstacleEncounter;
}

export function createEncounterScheduler(): EncounterScheduler {
  let lastPatternId: ObstaclePatternId | null = null;

  return {
    getNextEncounter(currentActiveMs: number, currentTier: number): ObstacleEncounter {
      // Clamp tier to valid range (1-5)
      const tier = Math.max(1, Math.min(5, currentTier));
      const tierConfig = TIERS[tier - 1];

      // Calculate encounter center time
      let encounterCenterMs: number;

      if (currentActiveMs === 0) {
        // First encounter: 6 seconds after start
        encounterCenterMs = 6000;
      } else {
        // Subsequent encounters: respect minimum spacing
        encounterCenterMs = currentActiveMs + tierConfig.minEncounterSpacingMs;
      }

      // Select pattern: introduce low barrier first, then alternate
      let selectedPattern: ObstaclePatternId;

      if (lastPatternId === null) {
        // First encounter: always low barrier
        selectedPattern = "low-barrier";
      } else if (tierConfig.allowedPatterns.length === 1) {
        // Only one pattern available (tier 1)
        selectedPattern = tierConfig.allowedPatterns[0];
      } else {
        // Alternate between patterns
        const nextPattern = lastPatternId === "low-barrier" ? "tall-barrier" : "low-barrier";
        selectedPattern = tierConfig.allowedPatterns.includes(nextPattern)
          ? nextPattern
          : tierConfig.allowedPatterns[0];
      }

      lastPatternId = selectedPattern;

      // Generate random track angle (0-360)
      const trackAngle = Math.random() * 360;

      return {
        patternId: selectedPattern,
        centerAtActiveMs: encounterCenterMs,
        trackAngle,
        warningIssued: false,
        timingMarkerIssued: false,
      };
    },
  };
}

export function getTier(score: number): number {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (score >= TIERS[i].scoreThreshold) {
      return TIERS[i].level;
    }
  }
  return 1;
}

export function getPattern(patternId: ObstaclePatternId): ObstaclePattern {
  return PATTERNS[patternId];
}

export function getTierConfig(tier: number): DifficultyTier {
  const config = TIERS.find((t) => t.level === tier);
  if (!config) {
    return TIERS[TIERS.length - 1]; // Return tier 5 as fallback
  }
  return config;
}
