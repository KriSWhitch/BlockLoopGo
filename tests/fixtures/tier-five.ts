import { createRun } from "@/modes/endless/run/run";

export function createTierFiveRunFixture() {
  return createRun({ initialTier: 5 });
}
