import { describe, expect, it } from "vitest";
import { createStorageService, type StorageLike } from "@/storage/browser-storage";
import { EMPTY_LEADERBOARD } from "@/records/leaderboard";
import { EMPTY_SETTINGS } from "@/settings/settings";

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  failWrites = false;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { if (this.failWrites) throw new Error("blocked"); this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

describe("browser storage adapter", () => {
  it("keeps the existing board and an independent Simplified board under separate keys", () => {
    const storage = new MemoryStorage();
    const service = createStorageService(() => storage);
    service.saveLeaderboard({ version: 1, records: [{ name: "Standard", score: 100 }] });
    service.saveLeaderboard({ version: 1, records: [{ name: "Simplified", score: 30 }] }, "simplified");
    expect(service.loadLeaderboard().records).toEqual([{ name: "Standard", score: 100 }]);
    expect(service.loadLeaderboard("simplified").records).toEqual([{ name: "Simplified", score: 30 }]);
    expect([...storage.values.keys()]).toEqual(["block-loop-go:leaderboard", "block-loop-go:leaderboard:simplified"]);
  });
  it("checks availability using a temporary key without changing saved data", () => {
    const storage = new MemoryStorage();
    storage.setItem("block-loop-go:leaderboard", "saved");
    const service = createStorageService(() => storage);
    expect(service.checkAvailability()).toBe(true);
    expect(storage.values.has("block-loop-go:leaderboard")).toBe(true);
    expect([...storage.values.keys()]).toEqual(["block-loop-go:leaderboard"]);
  });

  it("keeps gameplay available and provides in-memory fallback on blocked writes", () => {
    const storage = new MemoryStorage();
    storage.failWrites = true;
    const service = createStorageService(() => storage);
    expect(service.checkAvailability()).toBe(false);
    expect(service.saveLeaderboard(EMPTY_LEADERBOARD)).toBe(false);
    expect(service.loadLeaderboard()).toEqual(EMPTY_LEADERBOARD);
  });

  it("handles storage access throwing before any method can be called", () => {
    const service = createStorageService(() => { throw new Error("blocked"); });
    expect(service.checkAvailability()).toBe(false);
    expect(service.loadLeaderboard()).toEqual(EMPTY_LEADERBOARD);
    expect(service.loadSettings()).toEqual(EMPTY_SETTINGS);
    expect(service.saveSettings({ ...EMPTY_SETTINGS, theme: "light" })).toBe(false);
  });

  it("round-trips an independent theme and contrast setting under the same settings key", () => {
    const storage = new MemoryStorage();
    const service = createStorageService(() => storage);
    for (const highContrast of [false, true]) {
      const settings = { ...EMPTY_SETTINGS, theme: "light" as const, highContrast, reducedMotion: false };
      expect(service.saveSettings(settings)).toBe(true);
      expect(service.loadSettings()).toEqual(settings);
    }
    expect([...storage.values.keys()]).toEqual(["block-loop-go:settings"]);
  });
});
