import type { DifficultyTier, ObstaclePattern, ObstaclePatternId, PlacedEncounter } from "../types/endless";
import type { PacingAnchor } from "../types/endless";
import type { EncounterProfile } from "./profiles";

export function checkTierFivePacing(
  profile: EncounterProfile, existing: readonly PacingAnchor[], replacements: readonly PacingAnchor[],
): "density" | "spacing" | null {
  const affected = new Set(replacements.map(({ id }) => id));
  const proposed = [...existing.filter(({ id }) => !affected.has(id)), ...replacements]
    .sort((a, b) => a.ordinaryAngle - b.ordinaryAngle || a.ordinaryMs - b.ordinaryMs || a.id - b.id);
  for (let i = 1; i < proposed.length; i++) {
    const before = proposed[i - 1], after = proposed[i];
    if ((affected.has(before.id) || affected.has(after.id)) &&
      after.ordinaryMs - before.ordinaryMs < profile.tier5MinEncounterGapMs) return "spacing";
  }
  // Each dense rolling window also has one starting at its first included anchor.
  let end = 0, solids = 0, changed = 0;
  for (let start = 0; start < proposed.length; start++) {
    while (end < proposed.length && proposed[end].ordinaryAngle - proposed[start].ordinaryAngle < 360) {
      solids += proposed[end].solidCount;
      if (affected.has(proposed[end].id)) changed++;
      end++;
    }
    if (changed > 0 && solids > profile.tier5MaxSolidsPerRollingLap) return "density";
    solids -= proposed[start].solidCount;
    if (affected.has(proposed[start].id)) changed--;
  }
  return null;
}

export function createEncounterQueue() {
  let id = 0;
  let last: PlacedEncounter | undefined;
  let tallNext = false;
  let lastTier = 0;
  let needsProjection = false;
  const pending: PlacedEncounter[] = [];

  function fill(angle: number, at: number, tier: number) {
    const speed = getTierConfig(tier).turnsPerSecond * 360 / 1000;
    const cap = getTierConfig(tier).visibleCap;
    const leadDegrees = cap === 1 ? 2750 * speed : cap === 2 ? 187.2 : 306;
    for (;;) {
      const centerAngle = last ? last.centerAngle + (tier === 1 ? 432 : 144) : 6000 * speed;
      if (pending.length && centerAngle - leadDegrees > angle) break;
      const patternId = tier >= 2 && last && last.patternId !== "bird" ? "bird" :
        tier >= 2 && tallNext ? "tall-barrier" : "low-barrier";
      if (patternId !== "bird") tallNext = !tallNext;
      last = {
        id: ++id, patternId, centerAngle, leadDegrees,
        centerAtActiveMs: at + (centerAngle - angle) / speed,
        trackAngle: centerAngle % 360, warningIssued: false, timingMarkerIssued: false,
      };
      pending.push(last);
    }
    if (lastTier !== tier || needsProjection) {
      for (const encounter of pending) {
        encounter.centerAtActiveMs = at + (encounter.centerAngle - angle) / speed;
      }
      needsProjection = false;
      lastTier = tier;
    }
  }

  function shift(degrees: number) {
    needsProjection = true;
    for (const encounter of pending) {
      encounter.centerAngle += degrees;
      encounter.trackAngle = encounter.centerAngle % 360;
    }
  }

  return { pending, fill, shift };
}

// Define all 5 difficulty tiers with their thresholds and rules
const TIERS: DifficultyTier[] = [
  {
    level: 1,
    scoreThreshold: 0,
    turnsPerSecond: 0.2,
    visibleCap: 1,
  },
  {
    level: 2,
    scoreThreshold: 100,
    turnsPerSecond: 0.23,
    visibleCap: 2,
  },
  {
    level: 3,
    scoreThreshold: 250,
    turnsPerSecond: 0.26,
    visibleCap: 2,
  },
  {
    level: 4,
    scoreThreshold: 450,
    turnsPerSecond: 0.29,
    visibleCap: 3,
  },
  {
    level: 5,
    scoreThreshold: 700,
    turnsPerSecond: 0.32,
    visibleCap: 3,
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
  bird: {
    id: "bird",
    clearanceInTrackRadii: 0.26,
    requiredResponse: "stay-grounded",
    warningTextKey: "birdWarning",
  },
};

export function projectedTrackAngle(angle: number, fromMs: number, centerMs: number, tier: number): number {
  return (angle + (centerMs - fromMs) * (getTierConfig(tier).turnsPerSecond * 360 / 1000)) % 360;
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
