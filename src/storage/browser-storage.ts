import { decodeLeaderboard, EMPTY_LEADERBOARD, leaderboardKey } from "@/records/leaderboard";
import type { Leaderboard, LeaderboardCategory } from "@/records/types/records";
import { decodeSettings, EMPTY_SETTINGS, SETTINGS_KEY } from "@/settings/settings";
import type { Settings } from "@/settings/types/settings";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageService {
  checkAvailability(): boolean;
  loadLeaderboard(category?: LeaderboardCategory): Leaderboard;
  saveLeaderboard(board: Leaderboard, category?: LeaderboardCategory): boolean;
  loadSettings(): Settings;
  saveSettings(settings: Settings): boolean;
}

export function createStorageService(getStorage: () => StorageLike): StorageService {
  const read = <T>(key: string, decode: (raw: string | null) => T, fallback: T): T => {
    try { return decode(getStorage().getItem(key)); } catch { return fallback; }
  };
  const write = (key: string, value: unknown): boolean => {
    try { getStorage().setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  };
  return {
    checkAvailability() {
      const key = `block-loop-go:storage-check:${Math.random().toString(36).slice(2)}`;
      let storage: StorageLike | undefined;
      let available = false;
      try {
        storage = getStorage();
        storage.setItem(key, "ok");
        available = storage.getItem(key) === "ok";
      } catch {
        available = false;
      }
      if (storage) {
        try { storage.removeItem(key); } catch { available = false; }
      }
      return available;
    },
    loadLeaderboard: (category = "standard") => read(leaderboardKey(category), decodeLeaderboard, EMPTY_LEADERBOARD),
    saveLeaderboard: (board, category = "standard") => write(leaderboardKey(category), board),
    loadSettings: () => read(SETTINGS_KEY, decodeSettings, EMPTY_SETTINGS),
    saveSettings: (settings) => write(SETTINGS_KEY, settings),
  };
}

export function browserStorage(): StorageService {
  return createStorageService(() => window.localStorage);
}
