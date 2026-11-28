import { RunState, RunSnapshot, ObstaclePatternId, JumpResponse } from "./game-events";
import { createEncounterScheduler, getTier, getPattern, getTierConfig } from "./encounters";

const TRACK_RADIUS = 100; // Normalized radius in game units
const JUMP_ASCENT_RATE = 0.8; // R/s (radii per second)
const JUMP_DESCENT_RATE = 0.8; // R/s (radii per second)
const MIN_ASCENT_MS = 240; // milliseconds
const MAX_ASCENT_MS = 460; // milliseconds
const COLLISION_WINDOW_MS = 60; // ±60ms around encounter center

export interface Run {
  start(): void;
  pause(reason: "manual" | "hidden"): void;
  resume(): void;
  restart(): void;
  inputDown(): void;
  inputUp(): void;
  update(elapsedMs: number): void;
  
  getState(): RunState;
  getSnapshot(): RunSnapshot;
  getPlayerAngle(): number;
  getPlayerRadialOffset(): number;
  getJumpPhase(): "grounded" | "ascending" | "descending";
  isPlayerGrounded(): boolean;
  
  // Test helpers
  simulateCollision(): void;
  simulateCollisionAtMs(ms: number): void;
}

interface PlayerCharacter {
  angle: number; // 0-360 degrees
  radialOffset: number; // 0 when grounded, positive when jumping
  jumpPhase: "grounded" | "ascending" | "descending";
  jumpStartedAt: number | null; // Active elapsed ms when jump started
  inputHeld: boolean;
  ascentDurationMs: number; // How long the ascent phase lasted, in ms
}

interface PendingEncounter {
  patternId: ObstaclePatternId;
  centerAtActiveMs: number;
  trackAngle: number;
  warningIssued: boolean;
  timingMarkerIssued: boolean;
}

export function createRun(): Run {
  let state: RunState = "ready";
  let activeElapsedMs = 0;
  let scoringElapsedMs = 0;
  let unscoredApproachMs = 0;
  let score = 0;
  let tier = 1;
  let pauseReason: "manual" | "hidden" | null = null;
  let finalScore: number | null = null;

  let lastUpdateMs = 0;

  const player: PlayerCharacter = {
    angle: 0,
    radialOffset: 0,
    jumpPhase: "grounded",
    jumpStartedAt: null,
    inputHeld: false,
    ascentDurationMs: 0,
  };

  const scheduler = createEncounterScheduler();
  let currentTier = 1;
  let nextEncounter = scheduler.getNextEncounter(0, currentTier);
  let collisionAtMs: number | null = null;

  function calculateScore(): number {
    return Math.floor(scoringElapsedMs / 100);
  }

  function updateTierIfNeeded(): void {
    const newTier = getTier(score);
    if (newTier !== tier) {
      tier = newTier;
      currentTier = newTier;
    }
  }

  function getSnapshot(): RunSnapshot {
    return {
      state,
      score,
      finalScore,
      tier,
      pauseReason,
      qualifiesForLeaderboard: state === "ended" && finalScore !== null,
    };
  }

  function start(): void {
    if (state !== "ready") return;
    state = "active";
    activeElapsedMs = 0;
    scoringElapsedMs = 0;
    unscoredApproachMs = 0;
    score = 0;
    tier = 1;
    finalScore = null;
    lastUpdateMs = 0;
    
    player.angle = 0;
    player.radialOffset = 0;
    player.jumpPhase = "grounded";
    player.jumpStartedAt = null;
    player.ascentDurationMs = 0;
    player.inputHeld = false;

    currentTier = 1;
    nextEncounter = scheduler.getNextEncounter(0, currentTier);
    collisionAtMs = null;
  }

  function pause(reason: "manual" | "hidden"): void {
    if (state !== "active") return;
    state = "paused";
    pauseReason = reason;
    player.inputHeld = false; // Cancel any held input on pause
  }

  function resume(): void {
    if (state !== "paused") return;
    state = "active";
    pauseReason = null;
    // Reset lastUpdateMs to prevent jump in elapsed time
    lastUpdateMs = 0;
  }

  function restart(): void {
    if (state !== "ended") return;
    start();
  }

  function inputDown(): void {
    if (state !== "active") return;
    
    // Only start jump if grounded and not already held
    if (player.jumpPhase === "grounded" && !player.inputHeld) {
      player.inputHeld = true;
      player.jumpPhase = "ascending";
      player.jumpStartedAt = activeElapsedMs;
    }
  }

  function inputUp(): void {
    if (!player.inputHeld) return;
    
    player.inputHeld = false;
    
    // Transition to descending only if we've been ascending for at least MIN_ASCENT_MS
    if (player.jumpPhase === "ascending" && player.jumpStartedAt !== null) {
      const ascentDurationMs = activeElapsedMs - player.jumpStartedAt;
      if (ascentDurationMs >= MIN_ASCENT_MS) {
        player.jumpPhase = "descending";
        player.ascentDurationMs = ascentDurationMs;
      }
    }
  }

  function update(elapsedMs: number): void {
    if (state === "ready" || state === "ended" || state === "paused") return;

    // Calculate delta from last update
    let deltaMs: number;
    if (lastUpdateMs === 0) {
      // First update: process full elapsed time
      deltaMs = elapsedMs;
      lastUpdateMs = elapsedMs;
    } else {
      deltaMs = elapsedMs - lastUpdateMs;
      lastUpdateMs = elapsedMs;
    }

    if (deltaMs <= 0) return;

    activeElapsedMs += deltaMs;

    // Update player position (angle rotation based on tier speed)
    const tierConfig = getTierConfig(tier);
    const rotationPerSecond = tierConfig.turnsPerSecond * 360; // degrees/second
    player.angle = (player.angle + (rotationPerSecond * deltaMs) / 1000) % 360;

    // Handle jump physics
    if (player.jumpPhase !== "grounded") {
      if (player.jumpStartedAt === null) return;

      const jumpElapsedMs = activeElapsedMs - player.jumpStartedAt;

      if (player.jumpPhase === "ascending") {
        const maxAscentPx = (JUMP_ASCENT_RATE * MAX_ASCENT_MS) / 1000;
        player.radialOffset = Math.min((JUMP_ASCENT_RATE * jumpElapsedMs) / 1000, maxAscentPx);

        // Transition to descending if max ascent reached
        if (jumpElapsedMs >= MAX_ASCENT_MS) {
          player.jumpPhase = "descending";
          player.ascentDurationMs = MAX_ASCENT_MS;
        }
        // Or transition if not holding input and minimum ascent is met
        else if (!player.inputHeld && jumpElapsedMs >= MIN_ASCENT_MS) {
          player.jumpPhase = "descending";
          player.ascentDurationMs = jumpElapsedMs;
        }
      } else if (player.jumpPhase === "descending") {
        // Calculate height at peak
        const maxAscentPx = (JUMP_ASCENT_RATE * Math.min(player.ascentDurationMs, MAX_ASCENT_MS)) / 1000;
        
        const descentElapsedMs = jumpElapsedMs - player.ascentDurationMs;
        player.radialOffset = Math.max(0, maxAscentPx - (JUMP_DESCENT_RATE * descentElapsedMs) / 1000);

        // Land when offset reaches ground
        if (player.radialOffset <= 0) {
          player.radialOffset = 0;
          player.jumpPhase = "grounded";
          player.jumpStartedAt = null;
          player.ascentDurationMs = 0;
          player.inputHeld = false;
        }
      }
    }

    // Update score (only while not paused, and respecting unscoredApproachMs)
    if (unscoredApproachMs > 0) {
      const toConsume = Math.min(unscoredApproachMs, deltaMs);
      unscoredApproachMs -= toConsume;
    } else {
      scoringElapsedMs += deltaMs;
    }

    score = calculateScore();
    updateTierIfNeeded();

    // Check for collision with next encounter
    if (collisionAtMs !== null && activeElapsedMs >= collisionAtMs) {
      state = "ended";
      finalScore = score;
      return;
    }

    if (
      nextEncounter &&
      activeElapsedMs >= nextEncounter.centerAtActiveMs - COLLISION_WINDOW_MS &&
      activeElapsedMs <= nextEncounter.centerAtActiveMs + COLLISION_WINDOW_MS
    ) {
      // Check if player can clear the obstacle
      const pattern = getPattern(nextEncounter.patternId);
      const requiredClearance = pattern.clearanceInTrackRadii * TRACK_RADIUS;

      // Simple collision check: radial offset must exceed required clearance
      if (player.radialOffset < requiredClearance) {
        state = "ended";
        finalScore = score;
        return;
      } else {
        // Obstacle cleared, schedule next one
        nextEncounter = scheduler.getNextEncounter(activeElapsedMs, tier);
      }
    }
  }

  function simulateCollision(): void {
    if (state === "active") {
      state = "ended";
      finalScore = score;
    }
  }

  function simulateCollisionAtMs(ms: number): void {
    collisionAtMs = ms;
  }

  return {
    start,
    pause,
    resume,
    restart,
    inputDown,
    inputUp,
    update,
    
    getState: () => state,
    getSnapshot,
    getPlayerAngle: () => player.angle,
    getPlayerRadialOffset: () => player.radialOffset,
    getJumpPhase: () => player.jumpPhase,
    isPlayerGrounded: () => player.jumpPhase === "grounded",
    
    simulateCollision,
    simulateCollisionAtMs,
  };
}
