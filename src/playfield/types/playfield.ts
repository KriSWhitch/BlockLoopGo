import type { FrameSource } from "@/game/types/simulation";

export interface PlayfieldPalette {
  surface: string;
  outline: string;
  track: string;
  ball: string;
  obstacle: string;
  paint: string;
}

export interface GameSceneConfig {
  source: FrameSource;
  palette: PlayfieldPalette;
  reducedMotion: boolean;
  onScoreChange: (score: number) => void;
}

export interface GameHostProps {
  source: FrameSource;
  onScoreChange: GameSceneConfig["onScoreChange"];
  reducedMotion: boolean;
  theme: string;
  highContrast: boolean;
  ready: boolean;
  hidden: boolean;
  className: string;
  label: string;
}