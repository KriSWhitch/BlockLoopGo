import { createCertifiedPresentation } from "@/modes/endless/run/certified-presentation";
import { SIMPLIFIED_PROFILE } from "@/modes/endless/rules/profiles";
import { SIMPLIFIED_PATTERNS, STANDARD_PATTERNS } from "@/modes/endless/rules/patterns";

export function createCertifiedEncounterFixture(patternId: string | null, tier = 5, profileId: "standard" | "simplified" = "standard") {
  const patterns = profileId === "simplified" ? SIMPLIFIED_PATTERNS : STANDARD_PATTERNS;
  if (patternId === "paired-warnings") return createCertifiedPresentation({
    initialTier: 4, initialApproaches: [
      { patternId: "kiosk", centerMs: 1400, publishNoLaterThan: 500 },
      { patternId: "high-aircraft", centerMs: 2700, publishNoLaterThan: 500 },
    ],
  });
  if (patternId && patterns.some(({ id }) => id === patternId)) {
    return createCertifiedPresentation({
      profile: profileId === "simplified" ? SIMPLIFIED_PROFILE : undefined,
      initialTier: tier, waitForVisibleFrame: true,
      initialApproaches: [{ patternId, centerMs: patternId === "spire" ? 8000 : 4000 }],
    });
  }
  return createCertifiedPresentation();
}
