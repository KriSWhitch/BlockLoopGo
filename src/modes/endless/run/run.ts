import type { GameEvent, GameEventHandler, ObstacleEncounter, PlacedEncounter, Run, RunSnapshot, RunState } from "../types/endless";
import { createEncounterQueue, getTier, getTierConfig } from "../rules/encounters";
import { canAssistResume, getCueSchedule, retimeForAssistedResume } from "../rules/cues";
import { jumpPose, MAX_ASCENT_MS, MIN_ASCENT_MS, nextMotionSpan, sampleMotion } from "@/game/motion/motion-spans";
import { combineConfirmedContacts, findContact, strictlyBeforeContact } from "@/game/collision/continuous-contact";
import type { ContactBracket, JumpTrajectory, MotionSpan } from "@/game/types/simulation";
import { obstacleAngularReach, obstacleOutline } from "../rules/legacy-obstacle-geometry";
import { createPaintCycle } from "./paint-cycle";

export { createCertifiedRun } from "./certified-run";

const STEP_MS = 10;

export function createRun(options: { initialTier?: number } = {}): Run {
  const tierFloor = Math.max(1, Math.min(5, options.initialTier ?? 1));
  let state: RunState = "ready";
  let activeElapsedMs = 0;
  let excludedUntil = 0;
  let totalExcludedMs = 0;
  let survivalPoints = 0;
  let bonusPoints = 0;
  let paint = createPaintCycle();
  let tier = tierFloor;
  let pauseReason: "manual" | "hidden" | null = null;
  let finalScore: number | null = null;
  let scoreSubmission: { score: number; submitted: boolean } | null = null;
  let segmentStart = 0;
  let tierStartedAt = 0;
  let tierStartAngle = 0;
  let queue = createEncounterQueue();
  let collisionAtMs: number | null = null;
  let jumpStartedForEncounter = false;
  let resumePrepared = false;
  let pendingResume: { encounter: ObstacleEncounter; excludedMs: number } | null = null;
  const handlers = new Set<GameEventHandler>();
  const motionHandlers = new Set<(span: MotionSpan) => void>();
  let jump: JumpTrajectory | null = null;
  let motionStartedAt = 0;
  let inputHeld = false;
  const angleAt = (at: number) => tierStartAngle + (at - tierStartedAt) * (getTierConfig(tier).turnsPerSecond * 360 / 1000);
  const angle = () => angleAt(activeElapsedMs) % 360;
  const pose = () => jumpPose(activeElapsedMs, jump);
  const angularSpeed = () => getTierConfig(tier).turnsPerSecond * 360 / 1000;
  const total = () => survivalPoints + bonusPoints;

  const nextEncounter = () => queue.pending[0];
  const passAt = (encounter: PlacedEncounter) => encounter.centerAtActiveMs +
    obstacleAngularReach(encounter.patternId) / angularSpeed();
  const revealAt = (encounter: PlacedEncounter) => encounter.centerAtActiveMs - encounter.leadDegrees / angularSpeed();
  function visibleObstacles() {
    return queue.pending.filter((obstacle) => activeElapsedMs >= revealAt(obstacle) &&
      activeElapsedMs < passAt(obstacle)).map((obstacle) => ({ ...obstacle }));
  }

  const emit = (event: GameEvent) => handlers.forEach((handler) => handler(event));

  function getSnapshot(): RunSnapshot {
    return {
      state, score: total(), survivalPoints, bonusPoints, trackCoverage: paint.progress(), finalScore,
      tier, pauseReason, activeElapsedMs, scoreSubmission: scoreSubmission ? { ...scoreSubmission } : null,
    };
  }

  function setState(next: RunState) {
    if (state === next) return;
    state = next;
    emit({ type: "state-changed", state });
  }

  function start() {
    if (state !== "ready" && state !== "ended") return;
    activeElapsedMs = 0;
    excludedUntil = 0;
    totalExcludedMs = 0;
    survivalPoints = 0;
    bonusPoints = 0;
    paint = createPaintCycle();
    tier = tierFloor;
    finalScore = null;
    scoreSubmission = null;
    pauseReason = null;
    segmentStart = 0;
    tierStartedAt = 0;
    tierStartAngle = 0;
    queue = createEncounterQueue();
    queue.fill(0, 0, tier);
    collisionAtMs = null;
    jumpStartedForEncounter = false;
    jump = null;
    motionStartedAt = 0;
    resumePrepared = false;
    pendingResume = null;
    inputHeld = false;
    setState("active");
  }

  function pause(reason: "manual" | "hidden") {
    if (state === "paused" && reason === "hidden") {
      pauseReason = "hidden";
      resumePrepared = false;
      pendingResume = null;
      return;
    }
    if (state !== "active") return;
    inputUp();
    pauseReason = reason;
    resumePrepared = false;
    pendingResume = null;
    setState("paused");
  }

  function prepareResume(resumeAssistance = false) {
    if (state !== "paused") return;
    if (resumePrepared) return;
    const encounter = nextEncounter();
    if (encounter) {
      const schedule = getCueSchedule(encounter);
      const eligible = resumeAssistance && canAssistResume(encounter, activeElapsedMs, jumpStartedForEncounter);
      if (eligible) {
        const retimed = retimeForAssistedResume(encounter, activeElapsedMs, angle(), tier);
        pendingResume = retimed;
        emit({ type: "obstacle-warning", pattern: retimed.encounter.patternId, response: schedule.response });
      } else if (encounter.warningIssued) {
        emit({ type: "obstacle-warning", pattern: encounter.patternId, response: schedule.response });
      }
      if (!eligible && encounter.timingMarkerIssued && activeElapsedMs >= schedule.markerAt &&
        activeElapsedMs < passAt(encounter)) {
        emit({ type: "timing-marker", pattern: encounter.patternId });
      }
    }
    resumePrepared = true;
  }

  function resume(resumeAssistance = false) {
    if (state !== "paused") return;
    prepareResume(resumeAssistance);
    if (pendingResume) {
      queue.shift(pendingResume.excludedMs * angularSpeed());
      const encounter = nextEncounter();
      encounter.warningIssued = true;
      encounter.timingMarkerIssued = false;
      queue.fill(angleAt(activeElapsedMs), activeElapsedMs, tier);
      excludedUntil = Math.max(activeElapsedMs, excludedUntil) + pendingResume.excludedMs;
      totalExcludedMs += pendingResume.excludedMs;
      motionStartedAt = activeElapsedMs;
    }
    pendingResume = null;
    pauseReason = null;
    segmentStart = activeElapsedMs;
    resumePrepared = false;
    setState("active");
  }

  function restart() {
    if (state === "ended") start();
  }

  function inputDown() {
    if (state !== "active" || jump !== null || inputHeld) return;
    inputHeld = true;
    jump = { startedAt: activeElapsedMs, ascentMs: MAX_ASCENT_MS };
    motionStartedAt = activeElapsedMs;
    const encounter = nextEncounter();
    if (encounter) {
      const schedule = getCueSchedule(encounter);
      jumpStartedForEncounter ||= activeElapsedMs >= schedule.startOpensAt &&
        activeElapsedMs <= schedule.startClosesAt;
    }
  }

  function inputUp() {
    if (!inputHeld) return;
    inputHeld = false;
    if (jump && pose().phase === "ascending") {
      const ascentMs = Math.max(MIN_ASCENT_MS, activeElapsedMs - jump.startedAt);
      if (ascentMs !== jump.ascentMs) {
        jump.ascentMs = ascentMs;
        motionStartedAt = activeElapsedMs;
      }
    }
  }

  function commitMotion(span: MotionSpan, contact?: Pick<ContactBracket, "lowerMs" | "upperMs">) {
    activeElapsedMs = span.endMs;
    if (jump && activeElapsedMs === jump.startedAt + jump.ascentMs) motionStartedAt = activeElapsedMs;
    if (jump && pose().phase === "grounded") {
      jump = null;
      inputHeld = false;
      motionStartedAt = activeElapsedMs;
    }
    if (activeElapsedMs === excludedUntil) motionStartedAt = activeElapsedMs;
    const scoringElapsedMs = Math.max(activeElapsedMs, excludedUntil) - totalExcludedMs;
    survivalPoints = Math.floor(scoringElapsedMs / 100);
    for (const { cycle, tier: completionTier, atMs } of paint.advance(span, contact)) {
      const points = 10 * completionTier;
      bonusPoints += points;
      emit({ type: "track-completed", cycle, points, atMs });
    }
    motionHandlers.forEach((handler) => handler(span));
    if (collisionAtMs !== null && activeElapsedMs >= collisionAtMs) {
      finish();
      return;
    }

  }

  function advanceEncounter() {
    let encounter = nextEncounter();
    if (encounter && activeElapsedMs >= passAt(encounter)) {
      queue.pending.shift();
      emit({ type: "obstacle-cleared" });
      const nextTier = Math.max(tierFloor, getTier(survivalPoints));
      if (nextTier !== tier) {
        tierStartAngle = angleAt(activeElapsedMs);
        tierStartedAt = activeElapsedMs;
        tier = nextTier;
      }
      motionStartedAt = activeElapsedMs;
      jumpStartedForEncounter = false;
    }
    queue.fill(angleAt(activeElapsedMs), activeElapsedMs, tier);
    encounter = nextEncounter();
    if (!encounter) return;
    const cue = getCueSchedule(encounter);
    if (!encounter.warningIssued && activeElapsedMs >= revealAt(encounter)) {
      encounter.warningIssued = true;
      emit({ type: "obstacle-warning", pattern: encounter.patternId, response: cue.response });
    }
    if (!encounter.timingMarkerIssued && activeElapsedMs >= cue.markerAt) {
      encounter.timingMarkerIssued = true;
      emit({ type: "timing-marker", pattern: encounter.patternId });
    }
  }

  function update(elapsedMs: number) {
    if (state !== "active" || !Number.isFinite(elapsedMs)) return;
    if (collisionAtMs !== null && activeElapsedMs >= collisionAtMs) {
      finish();
      return;
    }
    const target = segmentStart + elapsedMs;
    while (target > activeElapsedMs && state === "active") {
      const gridStart = Math.floor(activeElapsedMs / STEP_MS) * STEP_MS;
      const encounter = nextEncounter();
      const checkpoint = encounter ? passAt(encounter) : Infinity;
      const cue = encounter ? getCueSchedule(encounter) : null;
      const warning = encounter && !encounter.warningIssued ? revealAt(encounter) : Infinity;
      const marker = encounter && !encounter.timingMarkerIssued ? cue!.markerAt : Infinity;
      const nextCue = Math.min(warning > activeElapsedMs ? warning : Infinity, marker > activeElapsedMs ? marker : Infinity);
      const scheduledEnd = Math.min(gridStart + STEP_MS, checkpoint, nextCue);
      const span = nextMotionSpan(activeElapsedMs, Math.min(target, scheduledEnd, collisionAtMs ?? Infinity), jump, angleAt, tier, excludedUntil);
      const contacts = queue.pending.flatMap((obstacle) => {
        const reachMs = obstacleAngularReach(obstacle.patternId) / angularSpeed();
        const lo = Math.max(gridStart, motionStartedAt, obstacle.centerAtActiveMs - reachMs);
        const hi = Math.min(scheduledEnd, obstacle.centerAtActiveMs + reachMs);
        if (hi <= lo || span.startMs >= hi) return [];
        const canonical = nextMotionSpan(lo, hi, jump, angleAt, tier, excludedUntil);
        const contact = findContact(canonical, obstacleOutline(obstacle.patternId, obstacle.trackAngle));
        return contact ? [contact] : [];
      });
      const contact = combineConfirmedContacts(contacts);
      if (contact && !strictlyBeforeContact(span.endMs, contact.lowerMs)) {
          // Don't adjudicate travel inside the bracket until overlap has been observed.
          if (contact.confirmedAtMs > span.endMs) break;
          if (contact.confirmedAtMs > span.startMs) {
            const end = sampleMotion(span, contact.confirmedAtMs);
            commitMotion({ ...span, endMs: contact.confirmedAtMs, endAngle: end.angle, endOffset: end.offset }, contact);
          }
          finish();
          break;
      }
      const forcedContact = span.endMs === collisionAtMs ? { lowerMs: span.endMs, upperMs: span.endMs } : undefined;
      commitMotion(span, forcedContact);
      if (state === "active") advanceEncounter();
    }
  }

  function finish() {
    if (state !== "active") return;
    finalScore = total();
    scoreSubmission = { score: finalScore, submitted: false };
    inputHeld = false;
    setState("ended");
    emit({ type: "collision", finalScore });
  }

  return {
    start,
    pause,
    prepareResume,
    resume,
    restart,
    inputDown,
    inputUp,
    update,
    subscribe(handler) { handlers.add(handler); return () => handlers.delete(handler); },
    subscribeMotion(handler) { motionHandlers.add(handler); return () => motionHandlers.delete(handler); },
    getState: () => state,
    getSnapshot,
    markScoreSubmitted() {
      if (scoreSubmission) scoreSubmission.submitted = true;
    },
    getPlayerAngle: angle,
    getPlayerRadialOffset: () => pose().offset,
    getJumpPhase: () => pose().phase,
    isPlayerGrounded: () => pose().phase === "grounded",
    getNextEncounter: () => nextEncounter() ? { ...nextEncounter() } : null,
    getVisibleObstacle: () => visibleObstacles()[0] ?? null,
    getVisibleObstacles: visibleObstacles,
    getPaintIntervals: () => paint.intervals(),
    simulateCollision() { finish(); },
    simulateCollisionAtMs(ms) { collisionAtMs = ms; },
  };
}

export { getRecommendedJumpWindow } from "../rules/cues";
