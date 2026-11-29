import { createCertifiedPresentation } from "@/modes/endless/run/certified-presentation";
import { OBSTACLE_CATALOG } from "@/modes/endless/rules/obstacle-catalog";
import { STANDARD_PROFILE } from "@/modes/endless/rules/profiles";

export function createCadenceFailureFixture() {
  const patterns = [STANDARD_PROFILE.patterns[0]!];
  const openingObstacle = OBSTACLE_CATALOG[patterns[0]!.solids[0]!.variant];
  const openingHoldMs = openingObstacle.action?.hold.minMs;
  if (openingHoldMs === undefined) throw new Error("Cadence-failure fixture requires an actionable opening pattern");
  const run = createCertifiedPresentation({
    profile: { ...STANDARD_PROFILE, patterns },
    randomSource: () => 0.5,
  });
  let releaseAt: number | null = null;
  const setCueOutput = run.setCueOutput.bind(run);
  let candidatesDisabled = false;
  return {
    ...run,
    setCueOutput(output: Parameters<typeof run.setCueOutput>[0]) {
      setCueOutput((cue) => {
        if (cue.kind === "opening") {
          run.inputDown();
          releaseAt = cue.publishedAtMs + openingHoldMs;
        }

        return output?.(cue) ?? true;
      });
    },
    update(elapsedMs: number) {
      if (!candidatesDisabled) {
        patterns.splice(0, patterns.length);
        candidatesDisabled = true;
      }
      if (releaseAt !== null && run.getSnapshot().activeElapsedMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      run.update(elapsedMs);
    },
  };
}

export function createOverlappingOpeningFixture() {
  const kiosk = STANDARD_PROFILE.patterns[0]!;
  const patterns = [
    { id: "high-aircraft", firstTier: 3, solids: [{ variant: "high-aircraft" as const, rate: -0.0032 }] },
    kiosk,
  ];
  // Repeat a 135° opening followed by two 180° gaps: high aircraft, kiosk, high aircraft.
  const samples = [0.2, 0.2, 0.2, 0, 0, 0.1, 0.9, 0.1];
  let index = 0;
  return createCertifiedPresentation({
    profile: { ...STANDARD_PROFILE, patterns },
    initialTier: 5,
    randomSource: () => samples[index++ % samples.length]!,
  });
}
