import { DEFAULT_JUMP_MOTION } from "@/game/motion/motion-spans";
import type { JumpMotion } from "@/game/types/simulation";
import { SIMPLIFIED_PATTERNS, STANDARD_PATTERNS, type EncounterPattern } from "./patterns";

export interface EncounterProfile {
  id: "standard" | "simplified";
  speedDegreesPerMs: readonly number[];
  survivalThresholds: readonly number[];
  visibleCaps: readonly number[];
  patterns: readonly EncounterPattern[];
  motion: JumpMotion;
  responseTimeScale: number;
  minWindowMs: number;
  warningLeadMs: number;
  warningReference: "open" | "close";
  tier5MaxSolidsPerRollingLap: number;
  tier5MinEncounterGapMs: number;
}

export interface StandardTierPacing {
  tier: number;
  minimumVisibleLeadMs: number;
  upcomingEncounterCount: number;
  visibleSolidCap: number;
}

export interface StandardTierCadenceTarget {
  tier: number;
  encountersPerFiveLaps: number;
  travelWindowDegrees: number;
  targetSpacingDegrees: number;
}

const STANDARD_TIER_LEADS_MS = [1000, 900, 800, 700, 600] as const;
const STANDARD_UPCOMING_ENCOUNTERS = [1, 2, 2, 3, 3] as const;
const STANDARD_CADENCE_COUNTS = [5, 6, 7, 8, 9] as const;
const STANDARD_CADENCE_WINDOW_DEGREES = 1800;

export function getStandardCadenceTarget(tier: number): StandardTierCadenceTarget {
  if (!Number.isInteger(tier) || tier < 1 || tier > STANDARD_CADENCE_COUNTS.length) {
    throw new RangeError(`Invalid Standard cadence tier: ${tier}`);
  }
  const encountersPerFiveLaps = STANDARD_CADENCE_COUNTS[tier - 1];
  return {
    tier,
    encountersPerFiveLaps,
    travelWindowDegrees: STANDARD_CADENCE_WINDOW_DEGREES,
    targetSpacingDegrees: Math.min(350, STANDARD_CADENCE_WINDOW_DEGREES / encountersPerFiveLaps),
  };
}

export function getStandardTierPacing(tier: number): StandardTierPacing {
  if (!Number.isInteger(tier) || tier < 1 || tier > STANDARD_TIER_LEADS_MS.length) {
    throw new RangeError(`Invalid Standard tier: ${tier}`);
  }
  const index = tier - 1;
  return {
    tier,
    minimumVisibleLeadMs: STANDARD_TIER_LEADS_MS[index],
    upcomingEncounterCount: STANDARD_UPCOMING_ENCOUNTERS[index],
    visibleSolidCap: STANDARD_PROFILE.visibleCaps[index],
  };
}

export const STANDARD_PROFILE: EncounterProfile = {
  id: "standard",
  speedDegreesPerMs: [0.20, 0.23, 0.26, 0.29, 0.32].map((turns) => turns * 360 / 1000),
  survivalThresholds: [0, 100, 250, 450, 700],
  visibleCaps: [1, 2, 2, 3, 3],
  patterns: STANDARD_PATTERNS,
  motion: DEFAULT_JUMP_MOTION,
  responseTimeScale: 1,
  minWindowMs: 100,
  warningLeadMs: 200,
  warningReference: "close",
  tier5MaxSolidsPerRollingLap: 4,
  tier5MinEncounterGapMs: 900,
};

export const SIMPLIFIED_PROFILE: EncounterProfile = {
  id: "simplified",
  speedDegreesPerMs: STANDARD_PROFILE.speedDegreesPerMs.map((speed) => speed / 5),
  survivalThresholds: [0, 320, 650, 980, 1310],
  visibleCaps: [1, 1, 1, 1, 1],
  patterns: SIMPLIFIED_PATTERNS,
  motion: { ascentRate: DEFAULT_JUMP_MOTION.ascentRate / 5, descentRate: DEFAULT_JUMP_MOTION.descentRate / 5 },
  responseTimeScale: 5,
  minWindowMs: 500,
  warningLeadMs: 1500,
  warningReference: "open",
  tier5MaxSolidsPerRollingLap: 4,
  tier5MinEncounterGapMs: 4500,
};
