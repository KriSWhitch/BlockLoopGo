export interface FrameClock {
  advance(timestamp: number, active: boolean, maxActiveDeltaMs?: number): number;
}

export type MotionPhase = "grounded" | "ascending" | "descending";

export interface MotionSpan {
  readonly startMs: number;
  readonly endMs: number;
  readonly startAngle: number;
  readonly endAngle: number;
  readonly phase: MotionPhase;
  readonly startOffset: number;
  readonly endOffset: number;
  readonly tier: number;
  readonly scoringEligible: boolean;
}

export interface JumpTrajectory {
  startedAt: number;
  ascentMs: number;
  motion?: JumpMotion;
}

export interface JumpMotion {
  ascentRate: number;
  descentRate: number;
}

export interface JumpHoldBand {
  minMs: number;
  maxMs: number;
}

export interface ContactBracket {
  lowerMs: number;
  upperMs: number;
  confirmedAtMs: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface EvaluatedSolid<Id extends string = string> {
  id: Id;
  innerRadius: number;
  points: readonly Point[];
}

export interface PlayfieldGeometryOptions<Id extends string = string> {
  width: number;
  height: number;
  view: "ready" | "active";
  playerAngle: number;
  radialOffset: number;
  solid?: EvaluatedSolid<Id>;
}

export interface PlayfieldGeometry<Id extends string = string> {
  availableBounds: { left: number; top: number; right: number; bottom: number };
  center: Point;
  trackRadius: number;
  playerPosition: Point;
  ballRadius: number;
  solidFootprint: (Omit<EvaluatedSolid<Id>, "points"> & { points: Point[] }) | null;
}

export interface SimulationFrame {
  ready: boolean;
  score: number;
  activeElapsedMs: number;
  playerAngle: number;
  radialOffset: number;
  traveledDegrees?: number;
  paintIntervals: readonly (readonly [number, number])[];
  solids: readonly (EvaluatedSolid & { detail: "detached" | "track-mounted" })[];
}

export interface FrameSource {
  isActive(): boolean;
  update(elapsedMs: number): void;
  getFrame(): SimulationFrame;
  maxActiveFrameDeltaMs?(): number | undefined;
  reportVisibleFrame?(solidIds: readonly string[], activeMs: number): void;
  subscribeMotion(listener: (span: MotionSpan) => void): () => void;
  subscribeReset(listener: () => void): () => void;
}