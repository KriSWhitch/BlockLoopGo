import type { ObstacleVariantId } from "../types/endless";

export interface EncounterPattern {
  id: string;
  firstTier: number;
  solids: readonly { variant: ObstacleVariantId; rate: number }[];
}

export const STANDARD_PATTERNS: readonly EncounterPattern[] = [
  { id: "kiosk", firstTier: 1, solids: [{ variant: "kiosk", rate: 0 }] },
  { id: "tower", firstTier: 2, solids: [{ variant: "tower", rate: 0 }] },
  { id: "mid-aircraft", firstTier: 2, solids: [{ variant: "mid-aircraft", rate: -0.016 }] },
  { id: "low-aircraft", firstTier: 3, solids: [{ variant: "low-aircraft", rate: -0.016 }] },
  { id: "high-aircraft", firstTier: 3, solids: [{ variant: "high-aircraft", rate: -0.016 }] },
  { id: "spire", firstTier: 4, solids: [{ variant: "spire", rate: 0 }] },
  { id: "kiosk-high", firstTier: 4, solids: [{ variant: "kiosk", rate: 0 }, { variant: "high-aircraft", rate: -0.016 }] },
];

export const SIMPLIFIED_PATTERNS: readonly EncounterPattern[] = STANDARD_PATTERNS
  .filter(({ solids }) => solids.length === 1)
  .map((pattern) => ({ ...pattern, solids: pattern.solids.map((solid) => ({ ...solid, rate: solid.rate / 5 })) }));
