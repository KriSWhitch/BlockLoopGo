"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AccessibilitySettings } from "@/settings/components/AccessibilitySettings";
import { Announcements } from "@/accessibility/Announcements";
import { createAudioCueController } from "@/accessibility/audio-cues";
import type { AnnouncementsProps, AudioCueController } from "@/accessibility/types/cues";
import { copy } from "./copy";
import type { CertifiedPresentationRun, GameEvent, PrimaryView, Run, SettingsReturnView } from "../types/endless";
import { GameIconButton } from "@/controls/components/GameIconButton";
import { JumpControl } from "@/controls/components/JumpControl";
import { LeaderboardTable } from "@/records/components/LeaderboardTable";
import type { ScoreRecord, ScoreSubmission } from "@/records/types/records";
import { createScoreSubmission, submitScore } from "@/records/score-submission";
import { ScoreEntry } from "@/records/components/ScoreEntry";
import { EMPTY_SETTINGS } from "@/settings/settings";
import type { Settings } from "@/settings/types/settings";
import { browserStorage } from "@/storage/browser-storage";
import { createCertifiedPresentation } from "../run/certified-presentation";
import { evaluateObstacleSolid } from "../rules/legacy-obstacle-geometry";
import type { FrameSource } from "@/game/types/simulation";
import { GameHost } from "@/playfield/components/GameHost";
import { RulesView } from "./RulesView";
import { difficultyLabel } from "../rules/rules-copy";

const RESUME_COUNTDOWN_MS = 2000;

function createFrameSource(run: Run | CertifiedPresentationRun): FrameSource {
  return {
    isActive: () => run.getState() === "active",
    update: (elapsedMs) => run.update(elapsedMs),
    getFrame: () => {
      if ("getFrame" in run) return run.getFrame();
      const { state, score, activeElapsedMs } = run.getSnapshot();
      return {
        ready: state === "ready", score, activeElapsedMs,
        playerAngle: run.getPlayerAngle(),
        radialOffset: run.getPlayerRadialOffset(),
        paintIntervals: run.getPaintIntervals(),
        solids: run.getVisibleObstacles().map((encounter) => ({
          ...evaluateObstacleSolid(encounter),
          id: String(encounter.id),
          detail: encounter.patternId === "bird" ? "detached" : "track-mounted",
        })),
      };
    },
    maxActiveFrameDeltaMs: () =>
      "maxActiveFrameDeltaMs" in run ? run.maxActiveFrameDeltaMs() : undefined,
    reportVisibleFrame: (solidIds, activeMs) => {
      if ("reportVisibleFrame" in run) run.reportVisibleFrame(solidIds, activeMs);
    },
    subscribeMotion: (listener) => run.subscribeMotion(listener),
    subscribeReset: (listener) => run.subscribe((event) => {
      if (event.type === "state-changed" && event.state === "active" && run.getSnapshot().activeElapsedMs === 0) listener();
    }),
  };
}

export function RunPanel() {
  const [run, setRun] = useState<Run | CertifiedPresentationRun>(() => createCertifiedPresentation({ waitForVisibleFrame: true }));
  const [certifiedFixtureReady, setCertifiedFixtureReady] = useState(false);
  const [snapshot, setSnapshot] = useState(() => run.getSnapshot());
  const [settings, setSettings] = useState<Settings>(EMPTY_SETTINGS);
  const [records, setRecords] = useState<ScoreRecord[]>([]);
  const [view, setView] = useState<PrimaryView>("game");
  const [settingsReturnView, setSettingsReturnView] = useState<SettingsReturnView>("ready");
  const [statusMessage, setStatusMessage] = useState<string>(copy.ready);
  const [obstacleMessage, setObstacleMessage] = useState<{ id: number; text: string } | null>(null);
  const [visibleCue, setVisibleCue] = useState("");
  const [certifiedOutput, setCertifiedOutput] = useState<NonNullable<AnnouncementsProps["encounterOutput"]>>({ warnings: [], timing: null });
  const visibleEncounterId = useRef<number | null>(null);
  const obstacleAnnouncementId = useRef(0);
  const [scoreMessage, setScoreMessage] = useState("");
  const [completion, setCompletion] = useState<{ cycle: number; points: number; atMs: number } | null>(null);
  const [persistenceNotice, setPersistenceNotice] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [submission, setSubmission] = useState<ScoreSubmission | null>(null);
  const [resumeCountdown, setResumeCountdown] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const storage = useMemo(() => browserStorage(), []);
  const frameSource = useMemo(() => createFrameSource(run), [run]);
  const audioRef = useRef<AudioCueController | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const resumeIntervalRef = useRef<number | null>(null);
  const lastRenderedScoreRef = useRef(-1);
  const settingsHeadingRef = useRef<HTMLHeadingElement>(null);
  const pauseHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const readySettingsRef = useRef<HTMLButtonElement>(null);
  const pauseSettingsRef = useRef<HTMLButtonElement>(null);
  const rulesTriggerRef = useRef<HTMLButtonElement>(null);
  const returnFromRules = useRef(false);
  const restoreSettingsFocusRef = useRef(false);
  const shouldFocusJumpRef = useRef(false);

  const reducedMotion = settings.reducedMotion ?? prefersReducedMotion;

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("fixture") === "certified-encounter") {
      void import("../../../../tests/fixtures/certified-encounter").then(({ createCertifiedEncounterFixture }) => {
        const tier = Number(params.get("tier"));
        const profile = params.get("profile") === "simplified" ? "simplified" : "standard";
        setRun(createCertifiedEncounterFixture(params.get("pattern"), Number.isInteger(tier) && tier >= 1 && tier <= 5 ? tier : 5, profile));
        setCertifiedFixtureReady(true);
      });
    } else if (params.get("fixture") === "tier5") {
      void import("../../../../tests/fixtures/tier-five").then(({ createTierFiveRunFixture }) => setRun(createTierFiveRunFixture()));
    } else if (params.get("fixture") === "cadence-failure") {
      void import("../../../../tests/fixtures/cadence-failure").then(({ createCadenceFailureFixture, createOverlappingOpeningFixture }) => {
        setRun(params.get("pattern") === "overlap" ? createOverlappingOpeningFixture() : createCadenceFailureFixture());
        setCertifiedFixtureReady(true);
      });
    } else if (params.get("fixture") === "cadence-transition") {
      void import("../../../../tests/fixtures/cadence-transition").then(({ createCadenceTransitionFixture }) => {
        const mode = params.get("mode") === "simplified" ? "simplified" : "standard";
        setRun(createCadenceTransitionFixture(mode));
        setCertifiedFixtureReady(true);
      });
    } else if (params.get("fixture") === "certified-visual") {
      void import("../../../../tests/fixtures/playfield").then(({ createCertifiedVisualFixture }) => {
        const fixture = createCertifiedVisualFixture(params.get("pattern"), params.get("pose"));
        if (fixture) setRun(fixture);
      });
    } else if (params.get("fixture") === "playfield") {
      const patternId = params.get("pattern");
      const pose = params.get("pose");
      if ((patternId === "low-barrier" || patternId === "tall-barrier" || patternId === "bird") &&
        (pose === "grounded" || pose === "threshold" || pose === "under")) {
        void import("../../../../tests/fixtures/playfield").then(({ createPlayfieldVisualFixture }) => {
          setRun(createPlayfieldVisualFixture({
            patternId,
            pose,
            painted: params.get("paint") === "1",
          }));
        });
      }
    }
  }, []);

  useEffect(() => setSnapshot(run.getSnapshot()), [run]);

  useEffect(() => {
    if (view === "pause") pauseHeadingRef.current?.focus();
    else if (view === "settings") {
      if (returnFromRules.current) {
        returnFromRules.current = false;
        rulesTriggerRef.current?.focus();
      } else settingsHeadingRef.current?.focus();
    }
    else if (view === "results") resultsHeadingRef.current?.focus();
    else if (view === "game" && snapshot.state === "active" && shouldFocusJumpRef.current) {
      shouldFocusJumpRef.current = false;
      document.getElementById("jump-control")?.focus();
    }
  }, [view, snapshot.state]);

  useEffect(() => {
    if (!restoreSettingsFocusRef.current || view === "settings") return;
    restoreSettingsFocusRef.current = false;
    (view === "pause" ? pauseSettingsRef.current : readySettingsRef.current)?.focus();
  }, [view]);

  useEffect(() => {
    setRecords(storage.loadLeaderboard().records);
    setSettings(storage.loadSettings());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(media.matches);
    const updatePreference = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, [storage]);

  useEffect(() => {
    audioRef.current = createAudioCueController();
    return () => audioRef.current?.destroy();
  }, []);

  const handleGameEvent = useCallback((event: GameEvent) => {
    function announceObstacle(text: string) {
      setObstacleMessage({ id: ++obstacleAnnouncementId.current, text });
    }
    if (event.type === "state-changed") {
      const next = run.getSnapshot();
      setSnapshot(next);
      const stateText = event.state === "active" ? copy.active : event.state === "paused" ? copy.paused :
        event.state === "ended" ? next.cadenceFailure ? copy.cadenceFailure : copy.ended : copy.ready;
      setStatusMessage(stateText);
      if (event.state !== "active" || next.activeElapsedMs === 0) setObstacleMessage(null);
      if (next.activeElapsedMs === 0) {
        visibleEncounterId.current = null;
        setVisibleCue("");
        setCertifiedOutput({ warnings: [], timing: null });
      }
      if (event.state === "ended" && next.finalScore !== null) {
        const category = next.difficulty ?? "standard";
        setSubmission(next.cadenceFailure ? null : createScoreSubmission(next.finalScore, category));
        setRecords(storage.loadLeaderboard(category).records);
        setView("results");
      } else if (event.state === "active") {
        if (next.activeElapsedMs === 0) setCompletion(null);
        setView("game");
      }
    } else if (event.type === "obstacle-warning") {
      const warning = event.pattern === "bird" ? copy.birdWarning :
        event.pattern === "low-barrier" ? copy.lowBarrierWarning : copy.tallBarrierWarning;
      announceObstacle(warning);
      setVisibleCue(warning);
    } else if (event.type === "timing-marker") {
      setVisibleCue(copy.timingMarker);
      if (!audioRef.current?.playMarker()) announceObstacle(copy.timingMarker);
    } else if (event.type === "obstacle-cleared") {
      if (event.encounterId === undefined || visibleEncounterId.current === event.encounterId) {
        visibleEncounterId.current = null;
        setVisibleCue("");
        setObstacleMessage(null);
      }
    } else if (event.type === "track-completed") {
      setCompletion(event);
      setSnapshot(run.getSnapshot());
    } else if (event.type === "collision") {
      setStatusMessage(`${copy.ended}. ${copy.finalScore}: ${event.finalScore}.`);
    }
  }, [run, storage]);

  useEffect(() => run.subscribe(handleGameEvent), [run, handleGameEvent]);

  useEffect(() => {
    if (!("setCueOutput" in run)) return;
    run.setCueOutput((cue) => {
      // The scheduler may publish multiple warnings in one update; acknowledge each DOM commit.
      visibleEncounterId.current = cue.encounterId;
      flushSync(() => {
        setCertifiedOutput((previous) => cue.kind === "warning"
        ? { ...previous, warnings: [...previous.warnings.slice(-7), cue],
          timing: cue.approachRevision > 0 ? null : previous.timing }
        : { ...previous, timing: cue });
        setVisibleCue(cue.text);
      });
      if (cue.kind !== "warning") audioRef.current?.playMarker();
      return true;
    });
    return () => run.setCueOutput(undefined);
  }, [run]);

  const handleScoreChange = useCallback((score: number) => {
    if (score !== lastRenderedScoreRef.current) {
      lastRenderedScoreRef.current = score;
      setSnapshot(run.getSnapshot());
    }
  }, [run]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      const countdownWasRunning = resumeTimerRef.current !== null;
      cancelResumeCountdown();
      if (run.getState() === "active" || countdownWasRunning) {
        run.pause("hidden");
        setSnapshot(run.getSnapshot());
        setStatusMessage(copy.paused);
        setView("pause");
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [run]);

  useEffect(() => () => {
    if (resumeTimerRef.current !== null) window.clearTimeout(resumeTimerRef.current);
    if (resumeIntervalRef.current !== null) window.clearInterval(resumeIntervalRef.current);
  }, []);

  function cancelResumeCountdown() {
    if (resumeTimerRef.current !== null) window.clearTimeout(resumeTimerRef.current);
    if (resumeIntervalRef.current !== null) window.clearInterval(resumeIntervalRef.current);
    resumeTimerRef.current = null;
    resumeIntervalRef.current = null;
    setResumeCountdown(null);
  }

  function syncStartedRunView() {
    const next = run.getSnapshot();
    setSnapshot(next);
    if (next.state === "ended") {
      setSubmission(next.cadenceFailure ? null :
        createScoreSubmission(next.finalScore ?? next.score, next.difficulty ?? settings.difficulty));
      setView("results");
      return;
    }
    setSubmission(null);
    setView("game");
  }

  function startRun() {
    if (!storage.checkAvailability()) setPersistenceNotice(copy.persistenceUnavailable);
    setRecords(storage.loadLeaderboard().records);
    void audioRef.current?.unlock().then((available) => {
      if (!available) setStatusMessage("Audio timing cue unavailable. Use spoken and visual obstacle cues.");
    });
    shouldFocusJumpRef.current = true;
    lastRenderedScoreRef.current = -1;
    if ("setNextDifficulty" in run) run.setNextDifficulty(settings.difficulty);
    run.start();
    syncStartedRunView();
  }

  function pauseRun() {
    if (resumeTimerRef.current !== null) return;
    if (run.getState() === "active") run.pause("manual");
    setSnapshot(run.getSnapshot());
    setView("pause");
  }

  function openSettings(from: SettingsReturnView) {
    if (run.getState() === "active") {
      run.pause("manual");
      setSnapshot(run.getSnapshot());
      setStatusMessage(copy.paused);
      from = "pause";
    }
    setSettingsReturnView(from);
    setView("settings");
  }

  function backFromSettings() {
    restoreSettingsFocusRef.current = true;
    setView(settingsReturnView === "ready" ? "game" : "pause");
  }

  function resumeRun() {
    if (resumeCountdown !== null) return;
    run.prepareResume(settings.resumeAssistance);
    setResumeCountdown(2);
    const started = Date.now();
    const updateCountdown = () => {
      const left = Math.max(0, Math.ceil((RESUME_COUNTDOWN_MS - (Date.now() - started)) / 1000));
      setResumeCountdown(left);
    };
    updateCountdown();
    resumeIntervalRef.current = window.setInterval(updateCountdown, 250);
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      if (resumeIntervalRef.current !== null) window.clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = null;
      setResumeCountdown(null);
      shouldFocusJumpRef.current = true;
      run.resume();
      setSnapshot(run.getSnapshot());
      setView("game");
    }, RESUME_COUNTDOWN_MS);
  }

  function restartRun() {
    shouldFocusJumpRef.current = true;
    lastRenderedScoreRef.current = -1;
    if ("setNextDifficulty" in run) run.setNextDifficulty(settings.difficulty);
    run.restart();
    setSaveMessage("");
    syncStartedRunView();
  }

  function changeSettings(next: Settings) {
    setSettings(next);
    if (!storage.saveSettings(next)) setPersistenceNotice(copy.persistenceUnavailable);
  }

  function saveScore(name: string): boolean {
    if (!submission) return false;
    const result = submitScore(submission, name, { version: 1, records });
    if (!result.submission.submitted || result.rank === null) return false;
    setRecords(result.board.records);
    setSubmission(result.submission);
    const durable = storage.saveLeaderboard(result.board, submission.category);
    run.markScoreSubmitted();
    setSnapshot(run.getSnapshot());
    setSaveMessage(`Record saved at rank ${result.rank}: ${name.trim()}, ${submission.score}.`);
    if (!durable) setPersistenceNotice("Saved for this page only. This record may not persist after reload.");
    else setPersistenceNotice("");
    return true;
  }

  function readScore() {
    setScoreMessage(`${copy.currentScore}: ${run.getSnapshot().score}.`);
    if (snapshot.state === "active") window.setTimeout(() => document.getElementById("jump-control")?.focus(), 0);
  }

  const shouldSubmit = submission !== null && snapshot.finalScore !== null &&
    !snapshot.cadenceFailure && (records.length < 10 || snapshot.finalScore > (records[9]?.score ?? -1)) && !submission.submitted;
  const completionMessage = completion ? copy.trackComplete(completion.points) : "";
  const showCompletion = completion && snapshot.activeElapsedMs - completion.atMs < 1800;
  const trackCoverage = `${copy.trackCoverage}: ${Math.floor(snapshot.trackCoverage * 100)}%`;
  const active = view === "game" && snapshot.state === "active";

  return (
    <section
      className="run-panel relative flex h-dvh w-full flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]"
      data-theme={settings.theme}
      data-high-contrast={settings.highContrast}
      data-reduced-motion={reducedMotion}
      data-view={view}
      data-certified-fixture-ready={certifiedFixtureReady || undefined}
      aria-label="Block Loop Go"
    >
      <GameHost
        className={`playfield absolute bg-[var(--surface)] ${view === "game" ? "" : view === "results" ? "pointer-events-none opacity-30" : "pointer-events-none opacity-0"}`}
        ready={snapshot.state === "ready"}
        hidden={view !== "game"}
        label="Circular track playfield with the player and upcoming barrier"
        source={frameSource}
        onScoreChange={handleScoreChange}
        reducedMotion={reducedMotion}
        theme={settings.theme}
        highContrast={settings.highContrast}
      />

      <div className={`relative z-10 flex h-full flex-col ${view === "game" || view === "results" ? "" : "bg-[var(--paper)]"}`}>
        {active && <JumpControl run={run} />}
        {active && visibleCue && settings.onScreenObstacleNotices && (
          <p aria-hidden="true" data-obstacle-notice className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit max-w-36 -translate-y-1/2 rounded-lg bg-[var(--surface)] p-2 text-center text-xs font-bold">
            {visibleCue}
          </p>
        )}
        <header className={`game-header relative grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pt-[max(14px,calc(0.875rem+env(safe-area-inset-top)))] pb-1.5 ${active ? "pointer-events-none z-30" : ""}`}>
          <div className="min-w-0">
            <p className="m-0 text-[0.65rem] font-bold tracking-[0.16em] text-[var(--muted)]">ENDLESS MODE</p>
            <h1 className="m-0 text-base font-bold leading-tight sm:text-xl">{copy.title}</h1>
            {view === "game" && (
              <p className={`run-state m-0 text-xs font-semibold text-[var(--muted)] ${active ? "sr-only" : ""}`}
              data-state={snapshot.state} data-tier={snapshot.tier} data-active-ms={snapshot.activeElapsedMs}>
                {copy[snapshot.state]}
              </p>
            )}
          </div>
          {active && (
            <>
              <div className="game-score min-w-12 text-center leading-none">
                <span className="block text-xs font-semibold text-[var(--muted)]">{copy.score}</span>
                <p className="current-score m-0 text-xl font-extrabold tabular-nums">{snapshot.score}</p>
              </div>
              <div className="game-header-actions flex items-center justify-self-end gap-2">
                <button type="button" className="game-action sr-only pointer-events-auto focus:not-sr-only focus:absolute focus:end-4 focus:top-full" onClick={readScore}>{copy.readCurrentScore}</button>
                <GameIconButton icon="settings" label={copy.settings} onClick={() => openSettings("pause")} />
                <GameIconButton icon="pause" label={copy.pause} onClick={pauseRun} />
              </div>
            </>
          )}
        </header>

        {view === "game" && (
          <main className="relative flex min-h-0 flex-1 flex-col justify-end px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            {snapshot.state === "ready" && (
              <div className="ready-controls relative mx-auto flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl bg-[var(--surface)]/95 p-4 text-center shadow-lg sm:p-5">
                <p className="m-0 text-sm">{copy.readyInstructions}</p>
                <p className="m-0 text-sm">Next attempt: {difficultyLabel(settings.difficulty)}</p>
                <div className="flex w-full gap-2">
                  <button type="button" className="game-primary flex-1" onClick={startRun}>{copy.start}</button>
                  <GameIconButton ref={readySettingsRef} icon="settings" label={copy.settings} onClick={() => openSettings("ready")} />
                </div>
              </div>
            )}
            {snapshot.state === "active" && (
              <div className="active-hud pointer-events-none relative mx-auto text-center">
                {showCompletion && <p className="m-0 text-sm font-bold" aria-hidden="true">{completionMessage}</p>}
                <p className="track-coverage m-0 text-sm font-semibold tabular-nums">{trackCoverage}</p>
                <p id="jump-instructions" className="m-0 inline-block rounded-sm px-1 text-xs text-[var(--muted)]">{copy.jumpInstructions}</p>
              </div>
            )}
          </main>
        )}

        {view === "pause" && (
          <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-4">
            <section className="grid w-full max-w-sm gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-xl" aria-labelledby="pause-heading">
              <h2 id="pause-heading" ref={pauseHeadingRef} tabIndex={-1} className="m-0 text-2xl font-bold">Paused</h2>
              <p className="m-0 text-[var(--muted)]">
                {snapshot.pauseReason === "hidden" ? "Run paused in background." : "Your run is paused."}
              </p>
              <p className="pause-score m-0 text-lg">{copy.currentScore}: <strong>{snapshot.score}</strong></p>
              {resumeCountdown !== null && <p role="status" className="m-0">Resuming in {resumeCountdown}...</p>}
              <div className="flex justify-center gap-3">
                <GameIconButton icon="play" label={copy.resume} onClick={resumeRun} disabled={resumeCountdown !== null} />
                <GameIconButton ref={pauseSettingsRef} icon="settings" label={copy.settings} onClick={() => openSettings("pause")} />
              </div>
            </section>
          </main>
        )}

        {view === "settings" && (
          <main className="flex min-h-0 flex-1 justify-center overflow-y-auto p-2 sm:p-3">
            <section className="my-auto w-full max-w-md rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl" aria-labelledby="settings-heading">
              <h2 id="settings-heading" ref={settingsHeadingRef} tabIndex={-1} className="mb-2 mt-0 text-2xl font-bold">Settings</h2>
              <AccessibilitySettings settings={settings} onChange={changeSettings} />
              <button type="button" ref={rulesTriggerRef} className="game-primary mt-2 w-full" onClick={() => setView("rules")}>Rules</button>
              <button type="button" className="game-primary mt-2 w-full" onClick={backFromSettings}>Back</button>
            </section>
          </main>
        )}

        {view === "rules" && <RulesView onBack={() => {
          returnFromRules.current = true;
          setView("settings");
        }} />}

        {view === "results" && (
          <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <section className="mx-auto w-full max-w-lg rounded-2xl bg-[var(--surface)] p-5 shadow-xl sm:p-6" aria-labelledby="results-heading">
              <h2 id="results-heading" ref={resultsHeadingRef} tabIndex={-1} className="mb-2 mt-0 text-2xl font-bold">
                {snapshot.cadenceFailure ? "Run ended" : "Run complete"}
              </h2>
              <p>{difficultyLabel(snapshot.difficulty ?? "standard")} attempt</p>
              {snapshot.cadenceFailure && <>
                <p role="alert">{copy.cadenceFailure}</p>
                <p>Run failed; cadence requirements were not met.</p>
              </>}
              <p className="text-lg">{copy.finalScore}: <strong>{snapshot.finalScore ?? snapshot.score}</strong></p>
              {persistenceNotice && <p role="status" className="border-s-4 border-[var(--focus)] px-3 py-2">{persistenceNotice}</p>}
              {shouldSubmit && <ScoreEntry onSubmit={saveScore} />}
              {saveMessage && <p role="status">{saveMessage}</p>}
              <p>{difficultyLabel(submission?.category ?? snapshot.difficulty ?? "standard")} leaderboard</p>
              <LeaderboardTable records={records} />
              <button type="button" className="game-primary mt-5 w-full" onClick={restartRun}>{copy.restart}</button>
            </section>
          </main>
        )}
      </div>

      {persistenceNotice && view !== "results" && <p role="status" className="sr-only">{persistenceNotice}</p>}
      <Announcements status={statusMessage} obstacle={obstacleMessage} scoreMessage={scoreMessage} recordMessage={saveMessage}
        encounterOutput={"setCueOutput" in run ? certifiedOutput : undefined}
        completion={completion ? { cycle: completion.cycle, message: completionMessage } : null} />
    </section>
  );
}
