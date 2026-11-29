import { describe, expect, it } from "vitest";
import { decodeSettings, EMPTY_SETTINGS } from "@/settings/settings";

describe("accessibility settings", () => {
  it("defaults Resume Assistance off and on-screen obstacle notices on", () => {
    expect(decodeSettings(null)).toEqual(EMPTY_SETTINGS);
    expect(EMPTY_SETTINGS.resumeAssistance).toBe(false);
    expect(EMPTY_SETTINGS.onScreenObstacleNotices).toBe(true);
  });

  it("restores both accessibility preferences from the persisted settings record", () => {
    const saved = { ...EMPTY_SETTINGS, resumeAssistance: true, onScreenObstacleNotices: false };
    expect(decodeSettings(JSON.stringify(saved))).toMatchObject({
      resumeAssistance: true,
      onScreenObstacleNotices: false,
    });
  });

  it("validates each persisted setting independently", () => {
    expect(decodeSettings(JSON.stringify({ version: 1, highContrast: true, reducedMotion: "yes", resumeAssistance: true }))).toEqual({
      version: 1, theme: "dark", highContrast: true, reducedMotion: null, resumeAssistance: true,
      difficulty: "standard", onScreenObstacleNotices: true,
    });
    });

    it.each([undefined, "sepia", false])("preserves valid legacy settings with theme %s", (theme) => {
      expect(decodeSettings(JSON.stringify({ version: 1, theme, highContrast: true, reducedMotion: false, resumeAssistance: true })))
        .toEqual({ version: 1, theme: "dark", highContrast: true, reducedMotion: false, resumeAssistance: true,
          difficulty: "standard", onScreenObstacleNotices: true });
    });

    it("decodes difficulty and visible notices independently", () => {
      expect(decodeSettings('{"version":1,"difficulty":"bad","onScreenObstacleNotices":false}'))
        .toMatchObject({ difficulty: "standard", onScreenObstacleNotices: false });
      expect(decodeSettings('{"version":1,"difficulty":"simplified","onScreenObstacleNotices":0}'))
        .toMatchObject({ difficulty: "simplified", onScreenObstacleNotices: true });
    });

  it("uses defaults for malformed or unsupported settings payloads", () => {
    expect(decodeSettings("{")).toEqual(EMPTY_SETTINGS);
    expect(decodeSettings(JSON.stringify({ version: 2 }))).toEqual(EMPTY_SETTINGS);
  });
});
