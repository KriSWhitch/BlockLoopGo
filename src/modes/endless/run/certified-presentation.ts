import { evaluatePlacedObstacle, OBSTACLE_CATALOG } from "../rules/obstacle-catalog";
import { SIMPLIFIED_PROFILE, STANDARD_PROFILE } from "../rules/profiles";
import { MAX_ACTIVE_FRAME_DELTA_MS } from "@/game/motion/frame-clock";
import type { CertifiedPresentationRun, GameEventHandler, PresentedCue, RunSnapshot } from "../types/endless";
import type { MotionSpan } from "@/game/types/simulation";
import { createCertifiedRun } from "./certified-run";
import { copy } from "../screens/copy";

export function createCertifiedPresentation(options?: Parameters<typeof createCertifiedRun>[0]): CertifiedPresentationRun {
  let run = createCertifiedRun(options);
  const restartProfile = options?.profile ? { ...options.profile, patterns: [...options.profile.patterns] } : undefined;
  let difficulty = options?.profile?.id ?? "standard";
  let nextDifficulty = difficulty;
  let output: ((cue: PresentedCue) => boolean) | undefined;
  const listeners = new Set<GameEventHandler>();
  const motionListeners = new Set<(span: MotionSpan) => void>();
  const emit = (event: Parameters<GameEventHandler>[0]) => listeners.forEach((listener) => listener(event));
  let pauseReason: RunSnapshot["pauseReason"] = null;
  let submitted = false;
  let assist = false;
  let frameElapsed = 0;
  let lastEncounter: number | undefined;

  function bindSimulation() {
    run.subscribePaint(({ cycle, points, atMs }) => emit({ type: "track-completed", cycle, points, atMs }));
    run.subscribeMotion((span) => motionListeners.forEach((listener) => listener(span)));
    run.setCueOutput((cue) => {
      const names = cue.certificate.solids.map(({ variant }) => OBSTACLE_CATALOG[variant].name.toLowerCase()).join(" and ");
      const name = names.charAt(0).toUpperCase() + names.slice(1);
      const action = cue.certificate.solids.map(({ variant }) => OBSTACLE_CATALOG[variant].action).find(Boolean);
      const response = action ? action.hold.minMs >= 300 ? copy.holdJump : copy.jump : copy.keepGoing;
      const text = cue.kind === "warning" ? copy.obstacleAhead(name, response) :
        cue.kind === "opening" ? copy.jumpWindowOpen : copy.obstacleClose(name, copy.keepGoing);
      return output?.({
        kind: cue.kind, encounterId: cue.encounterId, approachRevision: cue.approachRevision,
        publishedAtMs: cue.publishedAtMs, text,
      }) ?? false;
    });
  }
  bindSimulation();

  function getSnapshot(): RunSnapshot {
    const { state, survivalPoints, bonusPoints, activeMs, tier, trackCoverage, cadenceFailure } = run.getSnapshot();
    const score = survivalPoints + bonusPoints;
    return { state, difficulty, score, survivalPoints, bonusPoints, activeElapsedMs: activeMs, tier, trackCoverage, pauseReason,
      finalScore: state === "ended" ? score : null, scoreSubmission: state === "ended" ? { score, submitted } : null,
      cadenceFailure };
  }

  function start() {
    const before = run.getSnapshot().state;
    if (before !== "ready" && before !== "ended") return;
    if (before === "ended" || (!options?.initialApproaches && nextDifficulty !== difficulty)) {
      if (!options?.initialApproaches) difficulty = nextDifficulty;
      const profile = difficulty === "simplified" ? SIMPLIFIED_PROFILE :
        restartProfile?.id === difficulty ? restartProfile : STANDARD_PROFILE;
      run = createCertifiedRun({ ...options, profile });
      bindSimulation();
    }
    run.start();
    submitted = false;
    frameElapsed = 0;
    lastEncounter = run.getEncounters()[0]?.id;
    emit({ type: "state-changed", state: run.getSnapshot().state });
  }

  return {
    start,
    restart: start,
    pause(reason) {
      const before = run.getSnapshot().state;
      if (before !== "active" && before !== "paused") return;
      pauseReason = reason;
      assist = false;
      run.pause();
      if (before === "active") emit({ type: "state-changed", state: "paused" });
    },
    prepareResume(value) { assist = value ?? false; },
    resume() {
      if (run.getSnapshot().state !== "paused") return;
      pauseReason = null;
      frameElapsed = 0;
      run.resume(assist);
      assist = false;
      emit({ type: "state-changed", state: "active" });
    },
    inputDown: () => run.inputDown(),
    inputUp: () => run.inputUp(),
    update(elapsedMs) {
      if (run.getSnapshot().state !== "active" || !Number.isFinite(elapsedMs) || elapsedMs < frameElapsed) return;
      const delta = elapsedMs - frameElapsed;
      frameElapsed = elapsedMs;
      run.advance(delta);
      const snapshot = getSnapshot();
      if (snapshot.state === "ended") {
        emit({ type: "state-changed", state: "ended" });
        if (!snapshot.cadenceFailure) emit({ type: "collision", finalScore: snapshot.score });
      } else {
        const next = run.getEncounters()[0]?.id;
        if (next !== lastEncounter && lastEncounter !== undefined) emit({ type: "obstacle-cleared", encounterId: lastEncounter });
        lastEncounter = next;
      }
    },
    subscribe(handler) { listeners.add(handler); return () => listeners.delete(handler); },
    subscribeMotion(listener) { motionListeners.add(listener); return () => motionListeners.delete(listener); },
    getState: () => run.getSnapshot().state,
    getSnapshot,
    markScoreSubmitted() { if (run.getSnapshot().state === "ended") submitted = true; },
    getFrame() {
      const { state, activeMs, angle, offset, survivalPoints, bonusPoints } = run.getSnapshot();
      return { ready: state === "ready", score: survivalPoints + bonusPoints, activeElapsedMs: activeMs,
        playerAngle: angle, radialOffset: offset, traveledDegrees: angle, paintIntervals: run.getPaintIntervals(),
        solids: run.getVisibleSolids().map((solid) => ({ ...evaluatePlacedObstacle(solid, activeMs),
          detail: OBSTACLE_CATALOG[solid.variant].family === "aircraft" ? "detached" : "track-mounted" })),
      };
    },
    maxActiveFrameDeltaMs: () => difficulty === "standard" ? MAX_ACTIVE_FRAME_DELTA_MS : undefined,
    reportVisibleFrame: (solidIds, activeMs) => run.reportVisibleFrame(solidIds, activeMs),
    setNextDifficulty(value) { nextDifficulty = value; },
    setCueOutput(value) { output = value; },
  };
}
