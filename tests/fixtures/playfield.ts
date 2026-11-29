import type { SimulationFrame } from "@/game/types/simulation";
import { evaluatePlacedObstacle, OBSTACLE_CATALOG, placeObstacle } from "@/modes/endless/rules/obstacle-catalog";
import type { GameEventHandler, ObstaclePatternId, ObstacleVariantId, Run, RunSnapshot } from "@/modes/endless/types/endless";

export const REFERENCE_VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
] as const;

export const FIXTURE_OVERLAP = 0.024;

export function createCertifiedVisualFixture(variant: string | null, pose: string | null) {
  if (variant === "aircraft-pair") {
    let activeElapsedMs = 0;
    const aircraft = [-9, 9].map((angle) => placeObstacle(`aircraft-${angle}`, "high-aircraft", angle, 0, -0.016));
    return {
      ...createPlayfieldVisualFixture({ patternId: "bird", pose: "grounded" }),
      update(deltaMs: number) { activeElapsedMs += deltaMs; },
      getFrame: (): SimulationFrame => ({
        ready: false, score: 0, activeElapsedMs, playerAngle: 180, traveledDegrees: 0, radialOffset: 0,
        paintIntervals: [],
        solids: aircraft.map((solid) => ({ ...evaluatePlacedObstacle(solid, activeElapsedMs), detail: "detached" })),
      }),
    };
  }
  if (!variant || !Object.hasOwn(OBSTACLE_CATALOG, variant) || (pose !== "grounded" && pose !== "airborne")) return;
  const id = variant as ObstacleVariantId;
  const catalog = OBSTACLE_CATALOG[id];
  const solid = evaluatePlacedObstacle(placeObstacle(id, id, 0, 0, catalog.rate[1]), 0);
  const getFrame = (): SimulationFrame => ({
    ready: false, score: 0, activeElapsedMs: 0, playerAngle: 180, traveledDegrees: 0,
    radialOffset: pose === "grounded" ? 0 : 0.18,
    paintIntervals: [[315, 360], [0, 45], [135, 225]],
    solids: [{ ...solid, detail: catalog.family === "aircraft" ? "detached" : "track-mounted" }],
  });
  return { ...createPlayfieldVisualFixture({ patternId: "bird", pose: "grounded" }), getFrame };
}

export interface PlayfieldVisualFixtureOptions {
  patternId: ObstaclePatternId;
  pose: "grounded" | "threshold" | "under";
  painted?: boolean;
}

export function createPlayfieldVisualFixture(options: PlayfieldVisualFixtureOptions): Run {
  const clearanceInTrackRadii = options.patternId === "bird" ? 0.069 :
    options.patternId === "low-barrier" ? 0.064 : 0.2;
  const radialOffset = options.pose === "grounded" ? 0 : clearanceInTrackRadii -
    (options.pose === "under" ? (options.patternId === "bird" ? -FIXTURE_OVERLAP : FIXTURE_OVERLAP) : 0);
  const snapshot: RunSnapshot = {
    state: "active",
    score: 0,
    survivalPoints: 0,
    bonusPoints: 0,
    trackCoverage: 0,
    finalScore: null,
    tier: 2,
    pauseReason: null,
    activeElapsedMs: 5000,
    scoreSubmission: null,
  };
  const encounter = {
    id: 1,
    centerAngle: 0,
    leadDegrees: 120,
    patternId: options.patternId,
    centerAtActiveMs: 10_000,
    trackAngle: 0,
    warningIssued: true,
    timingMarkerIssued: false,
  };
  const handlers = new Set<GameEventHandler>();

  return {
    start() {},
    pause() {},
    prepareResume() {},
    resume() {},
    restart() {},
    inputDown() {},
    inputUp() {},
    update() {},
    subscribe(handler) { handlers.add(handler); return () => handlers.delete(handler); },
    subscribeMotion() { return () => {}; },
    getState: () => snapshot.state,
    getSnapshot: () => ({ ...snapshot }),
    markScoreSubmitted() {},
    getPlayerAngle: () => 0,
    getPlayerRadialOffset: () => radialOffset,
    getJumpPhase: () => "grounded",
    isPlayerGrounded: () => true,
    getNextEncounter: () => ({ ...encounter }),
    getVisibleObstacle: () => ({ ...encounter }),
    getVisibleObstacles: () => [{ ...encounter }],
    getPaintIntervals: () => options.painted ? [[0, 30], [330, 360]] : [],
    simulateCollision() {},
    simulateCollisionAtMs() {},
  };
}
