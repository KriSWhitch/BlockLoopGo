import { createCertifiedPresentation } from "@/modes/endless/run/certified-presentation";
import { STANDARD_PATTERNS } from "@/modes/endless/rules/patterns";

export function createCertifiedEncounterFixture(patternId: string | null, tier = 5) {
  if (patternId === "paired-warnings") return createCertifiedPresentation({
    initialTier: 4, initialApproaches: [
      { patternId: "kiosk", centerMs: 1400, publishNoLaterThan: 500 },
      { patternId: "high-aircraft", centerMs: 2700, publishNoLaterThan: 500 },
    ],
  });
  if (patternId && STANDARD_PATTERNS.some(({ id }) => id === patternId)) {
    return createCertifiedPresentation({
      initialTier: tier, waitForVisibleFrame: true, initialApproaches: [{ patternId, centerMs: 4000 }],
    });
  }
  return createCertifiedPresentation();
}
