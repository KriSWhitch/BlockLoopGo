import { describe, expect, it } from "vitest";
import { decodeSettings, EMPTY_SETTINGS } from "@/settings/settings";

describe("accessibility settings", () => {
  it("defaults Resume Assistance off and reduced motion to system preference", () => {
    expect(decodeSettings(null)).toEqual(EMPTY_SETTINGS);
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
