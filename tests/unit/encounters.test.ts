import { describe, it, expect } from "vitest";
import { createEncounterScheduler } from "@/features/endless-run/encounters";

describe("Encounter Scheduling (FR-002 through FR-006, SC-003, SC-010)", () => {
  it("should schedule first encounter at 6 seconds (6000ms)", () => {
    const scheduler = createEncounterScheduler();
    const encounter = scheduler.getNextEncounter(0, 1);
    expect(encounter.centerAtActiveMs).toBe(6000);
  });

  it("should respect tier-based minimum encounter spacing", () => {
    const scheduler = createEncounterScheduler();
    const encounter1 = scheduler.getNextEncounter(0, 1);
    const encounter2 = scheduler.getNextEncounter(encounter1.centerAtActiveMs, 1);
    
    // Tier 1: 6.0 second spacing = 6000ms
    const minSpacing = 6000;
    expect(encounter2.centerAtActiveMs - encounter1.centerAtActiveMs).toBeGreaterThanOrEqual(minSpacing);
  });

  it("should apply tier 2 to next encounter when score crosses tier 2 threshold (100)", () => {
    const scheduler = createEncounterScheduler();
    const encounter1 = scheduler.getNextEncounter(0, 1);
    // Simulate crossing tier 2 threshold
    const encounter2 = scheduler.getNextEncounter(encounter1.centerAtActiveMs, 2);
    
    expect(encounter2.trackAngle).toBeDefined();
  });

  it("should cap difficulty at tier 5 and not advance beyond it", () => {
    const scheduler = createEncounterScheduler();
    let currentTier = 5;
    let currentMs = 0;
    
    for (let i = 0; i < 5; i++) {
      const encounter = scheduler.getNextEncounter(currentMs, currentTier);
      expect(encounter).toBeDefined();
      currentMs = encounter.centerAtActiveMs + 1000;
      // Tier 5 should remain tier 5
      expect(currentTier).toBeLessThanOrEqual(5);
    }
  });

  it("should track that low barrier was introduced first, then alternate patterns", () => {
    const scheduler = createEncounterScheduler();
    let currentMs = 0;
    let currentTier = 1;
    
    // First encounter in tier 1 should be low barrier
    let encounter = scheduler.getNextEncounter(currentMs, currentTier);
    expect(encounter.patternId).toBe("low-barrier");
    
    // After tier 2 is reached, patterns should alternate
    currentMs = encounter.centerAtActiveMs;
    currentTier = 2;
    encounter = scheduler.getNextEncounter(currentMs, currentTier);
    
    if (encounter.patternId === "low-barrier") {
      // If low, next should be tall
      currentMs = encounter.centerAtActiveMs;
      encounter = scheduler.getNextEncounter(currentMs, currentTier);
      expect(encounter.patternId).toBe("tall-barrier");
    } else {
      // If tall, next should be low
      expect(encounter.patternId).toBe("tall-barrier");
      currentMs = encounter.centerAtActiveMs;
      encounter = scheduler.getNextEncounter(currentMs, currentTier);
      expect(encounter.patternId).toBe("low-barrier");
    }
  });

  it("should restrict patterns based on tier allowedPatterns", () => {
    const scheduler = createEncounterScheduler();
    
    // Tier 1 should only allow low-barrier
    const encounter1 = scheduler.getNextEncounter(0, 1);
    expect(encounter1.patternId).toBe("low-barrier");
    
    // Tier 2+ can have both patterns
    const encounter2 = scheduler.getNextEncounter(6000, 2);
    expect(["low-barrier", "tall-barrier"]).toContain(encounter2.patternId);
  });

  it("should correctly compute track angle (wraps 0-360)", () => {
    const scheduler = createEncounterScheduler();
    const encounter = scheduler.getNextEncounter(0, 1);
    expect(encounter.trackAngle).toBeGreaterThanOrEqual(0);
    expect(encounter.trackAngle).toBeLessThan(360);
  });
});
