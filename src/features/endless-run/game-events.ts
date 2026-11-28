export type RunState = "ready" | "active" | "paused" | "ended";
export type ObstaclePatternId = "low-barrier" | "tall-barrier";
export type JumpResponse = "tap" | "hold";

export interface RunSnapshot {
  state: RunState;
  score: number;
  finalScore: number | null;
  tier: number;
  pauseReason: "manual" | "hidden" | null;
  qualifiesForLeaderboard: boolean;
}

export type GameEvent =
  | { type: "state-changed"; state: RunState }
  | { type: "obstacle-warning"; pattern: ObstaclePatternId; response: JumpResponse }
  | { type: "collision"; finalScore: number }
  | { type: "record-saved"; rank: number; score: number }
  | { type: "persistence-unavailable" };

export type GameEventHandler = (event: GameEvent) => void;