export type Difficulty = "standard" | "simplified";

export interface Settings {
  version: 1;
  theme: "dark" | "light";
  highContrast: boolean;
  reducedMotion: boolean | null;
  resumeAssistance: boolean;
  difficulty: Difficulty;
  onScreenObstacleNotices: boolean;
}

export interface AccessibilitySettingsProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}