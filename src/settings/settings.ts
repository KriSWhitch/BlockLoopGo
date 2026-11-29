import type { Settings } from "./types/settings";

export const SETTINGS_KEY = "block-loop-go:settings";
export const EMPTY_SETTINGS: Settings = {
  version: 1, theme: "dark", highContrast: false, reducedMotion: null, resumeAssistance: false,
  difficulty: "standard", onScreenObstacleNotices: true,
};

export function decodeSettings(raw: string | null): Settings {
  if (!raw) return { ...EMPTY_SETTINGS };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return { ...EMPTY_SETTINGS };
    const settings = value as Partial<Settings>;
    if (settings.version !== 1) return { ...EMPTY_SETTINGS };
    return {
      version: 1,
      theme: settings.theme === "light" ? "light" : "dark",
      highContrast: typeof settings.highContrast === "boolean" ? settings.highContrast : false,
      reducedMotion: typeof settings.reducedMotion === "boolean" ? settings.reducedMotion : null,
      resumeAssistance: typeof settings.resumeAssistance === "boolean" ? settings.resumeAssistance : false,
      difficulty: settings.difficulty === "simplified" ? "simplified" : "standard",
      onScreenObstacleNotices: typeof settings.onScreenObstacleNotices === "boolean" ? settings.onScreenObstacleNotices : true,
    };
  } catch {
    return { ...EMPTY_SETTINGS };
  }
}
