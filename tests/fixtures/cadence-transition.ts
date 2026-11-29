import { createCertifiedPresentation } from "@/modes/endless/run/certified-presentation";
import { OBSTACLE_CATALOG } from "@/modes/endless/rules/obstacle-catalog";
import { SIMPLIFIED_PROFILE, STANDARD_PROFILE, type EncounterProfile } from "@/modes/endless/rules/profiles";

export function createCadenceTransitionFixture(mode: "standard" | "simplified") {
  const sourceProfile = mode === "simplified" ? SIMPLIFIED_PROFILE : STANDARD_PROFILE;
  const pattern = sourceProfile.patterns.find(({ id }) => id === "kiosk");
  if (!pattern) throw new Error(`${mode} fixture requires the kiosk pattern`);
  const openingHoldMs = OBSTACLE_CATALOG.kiosk.action?.hold.minMs;
  if (openingHoldMs === undefined) throw new Error("Cadence transition fixture requires an actionable pattern");

  const profile: EncounterProfile = { ...sourceProfile, patterns: [pattern] };
  const run = createCertifiedPresentation({ profile, randomSource: () => 0.5 });
  let releaseAt: number | null = null;
  const setCueOutput = run.setCueOutput.bind(run);

  return {
    ...run,
    setCueOutput(output: Parameters<typeof run.setCueOutput>[0]) {
      setCueOutput((cue) => {
        if (cue.kind === "opening") {
          run.inputDown();
          releaseAt = cue.publishedAtMs + openingHoldMs * profile.responseTimeScale;
        }
        return output?.(cue) ?? true;
      });
    },
    update(elapsedMs: number) {
      if (releaseAt !== null && run.getSnapshot().activeElapsedMs >= releaseAt) {
        run.inputUp();
        releaseAt = null;
      }
      run.update(elapsedMs);
    },
  };
}
