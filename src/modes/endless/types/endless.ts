import type { MotionPhase, MotionSpan, SimulationFrame } from "@/game/types/simulation";
import type { Difficulty } from "@/settings/types/settings";

export type RunState = "ready" | "active" | "paused" | "ended";
export type BarrierPatternId = "low-barrier" | "tall-barrier";
export type ObstaclePatternId = BarrierPatternId | "bird";
export type JumpResponse = "tap" | "hold";
export type ObstacleResponse = JumpResponse | "stay-grounded";
export type ObstacleVariantId = "kiosk" | "tower" | "spire" | "low-aircraft" | "mid-aircraft" | "high-aircraft";

export interface PlacedObstacle {
  readonly id: string;
  readonly variant: ObstacleVariantId;
  readonly angle: number;
  readonly referenceMs: number;
  readonly degreesPerMs: number;
}

export interface ScheduledObstacle extends PlacedObstacle {
  readonly visibleFromMs: number;
  readonly scheduledVisibleFromMs: number;
  readonly visibleUntilMs: number;
  readonly responseDemandMs: number;
  readonly predictedResponseDemandMs: number;
  readonly visibleLeadMs: number;
  readonly tier: number;
  readonly minimumLeadMs: number;
}

export interface PacingAnchor {
  id: number;
  ordinaryAngle: number;
  ordinaryMs: number;
  solidCount: number;
}

export interface EncounterResponsePoint {
  encounterId: number;
  responseDemandMs: number;
  responseTravelDegrees: number;
  tier: number;
  solidCount: number;
}

export interface CadenceScheduleState {
  tier: number;
  tierWindowStartTravelDegrees: number;
  tierWindowEndTravelDegrees: number;
  lastCommittedResponseTravelDegrees: number | null;
  nextTargetTravelDegrees: number;
  cadencePhaseDegrees: number;
  committedPoints: readonly EncounterResponsePoint[];
  cadenceFailure: boolean;
}

export interface RunSnapshot {
  difficulty?: Difficulty;
  state: RunState;
  score: number;
  survivalPoints: number;
  bonusPoints: number;
  trackCoverage: number;
  finalScore: number | null;
  tier: number;
  cadenceFailure?: boolean;
  pauseReason: "manual" | "hidden" | null;
  activeElapsedMs: number;
  scoreSubmission: { score: number; submitted: boolean } | null;
}

export type GameEvent =
  | { type: "state-changed"; state: RunState }
  | { type: "obstacle-warning"; pattern: ObstaclePatternId; response: ObstacleResponse }
  | { type: "obstacle-cleared"; encounterId?: number }
  | { type: "timing-marker"; pattern: ObstaclePatternId }
  | { type: "track-completed"; cycle: number; points: number; atMs: number }
  | { type: "collision"; finalScore: number }
  | { type: "record-saved"; rank: number; score: number }
  | { type: "persistence-unavailable" };

export type GameEventHandler = (event: GameEvent) => void;

export type PrimaryView = "game" | "pause" | "settings" | "rules" | "results";
export type SettingsReturnView = "ready" | "pause";

export interface DifficultyTier {
  level: number;
  scoreThreshold: number;
  turnsPerSecond: number;
  visibleCap: number;
}

export interface ObstaclePattern {
  id: ObstaclePatternId;
  clearanceInTrackRadii: number;
  requiredResponse: ObstacleResponse;
  warningTextKey: string;
}

export interface ObstacleEncounter {
  patternId: ObstaclePatternId;
  centerAtActiveMs: number;
  trackAngle: number;
  warningIssued: boolean;
  timingMarkerIssued: boolean;
}

export interface PlacedEncounter extends ObstacleEncounter {
  id: number;
  centerAngle: number;
  leadDegrees: number;
}

export interface Run {
  start(): void;
  pause(reason: "manual" | "hidden"): void;
  prepareResume(resumeAssistance?: boolean): void;
  resume(resumeAssistance?: boolean): void;
  restart(): void;
  inputDown(): void;
  inputUp(): void;
  update(elapsedMs: number): void;
  subscribe(handler: GameEventHandler): () => void;
  subscribeMotion(handler: (span: MotionSpan) => void): () => void;
  getState(): RunState;
  getSnapshot(): RunSnapshot;
  markScoreSubmitted(): void;
  getPlayerAngle(): number;
  getPlayerRadialOffset(): number;
  getJumpPhase(): MotionPhase;
  isPlayerGrounded(): boolean;
  getNextEncounter(): Readonly<PlacedEncounter> | null;
  getVisibleObstacle(): Readonly<PlacedEncounter> | null;
  getVisibleObstacles(): readonly Readonly<PlacedEncounter>[];
  getPaintIntervals(): readonly (readonly [number, number])[];
  simulateCollision(): void;
  simulateCollisionAtMs(ms: number): void;
}

export interface CertifiedPresentationRun extends Pick<Run, "start" | "pause" | "prepareResume" | "resume" |
  "restart" | "inputDown" | "inputUp" | "update" | "subscribe" | "subscribeMotion" | "getState" |
  "getSnapshot" | "markScoreSubmitted"> {
  getFrame(): SimulationFrame;
  maxActiveFrameDeltaMs(): number | undefined;
  reportVisibleFrame(solidIds: readonly string[], activeMs: number): void;
  setNextDifficulty(difficulty: Difficulty): void;
  setCueOutput(output: ((cue: PresentedCue) => boolean) | undefined): void;
}

export interface RulesViewProps {
  onBack: () => void;
}

export interface PresentedCue {
  kind: "warning" | "opening" | "near";
  encounterId: number;
  approachRevision: number;
  publishedAtMs: number;
  text: string;
}