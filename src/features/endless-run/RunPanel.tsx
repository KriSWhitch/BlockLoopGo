"use client";

import { useEffect, useRef, useState } from "react";
import { JumpControl } from "./JumpControl";
import { createRun, Run } from "./run";
import { GameScene, GameSceneConfig } from "./GameScene";
import { RunSnapshot } from "./game-events";

export function RunPanel() {
  const [run, setRun] = useState<Run | null>(null);
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(null);
  const gameRef = useRef<import("phaser").Game | null>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Initialize run
  useEffect(() => {
    const newRun = createRun();
    setRun(newRun);
    setSnapshot(newRun.getSnapshot());

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Update snapshot on each animation frame
  useEffect(() => {
    if (!run) return;

    const updateLoop = (time: number) => {
      if (lastTimeRef.current === 0) {
        lastTimeRef.current = time;
      } else {
        const deltaTime = time - lastTimeRef.current;
        run.update(lastTimeRef.current + deltaTime);
        lastTimeRef.current = time;
      }

      setSnapshot(run.getSnapshot());
      animationFrameRef.current = requestAnimationFrame(updateLoop);
    };

    animationFrameRef.current = requestAnimationFrame(updateLoop);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [run]);

  const handleStart = () => {
    if (run) {
      run.start();
      setSnapshot(run.getSnapshot());
      lastTimeRef.current = 0;
    }
  };

  const handleJumpDown = () => {
    if (run && snapshot?.state === "active") {
      run.inputDown();
    }
  };

  const handleJumpUp = () => {
    if (run) {
      run.inputUp();
    }
  };

  const handlePause = () => {
    if (run && snapshot?.state === "active") {
      run.pause("manual");
      setSnapshot(run.getSnapshot());
    }
  };

  const handleResume = () => {
    if (run && snapshot?.state === "paused") {
      run.resume();
      setSnapshot(run.getSnapshot());
      lastTimeRef.current = 0;
    }
  };

  const handleRestart = () => {
    if (run && snapshot?.state === "ended") {
      run.restart();
      setSnapshot(run.getSnapshot());
      lastTimeRef.current = 0;
    }
  };

  if (!snapshot) {
    return <div className="run-panel">Loading...</div>;
  }

  return (
    <div className="run-panel">
      <div className="run-info">
        <div className="run-state">{snapshot.state.toUpperCase()}</div>
        <div className="score-display">
          <div className="current-score">
            <span className="label">Current Score:</span>
            <span className="value">{snapshot.score}</span>
          </div>
          {snapshot.finalScore !== null && (
            <div className="final-score">
              <span className="label">Final Score:</span>
              <span className="value">{snapshot.finalScore}</span>
            </div>
          )}
        </div>
        <div className="tier-display">
          <span className="label">Tier:</span>
          <span className="value">{snapshot.tier}</span>
        </div>
      </div>

      <div className="run-controls">
        {snapshot.state === "ready" && (
          <button onClick={handleStart} className="btn btn-primary">
            Start
          </button>
        )}

        {snapshot.state === "active" && (
          <>
            <JumpControl onJumpStart={handleJumpDown} onJumpEnd={handleJumpUp} />
            <button onClick={handlePause} className="btn btn-secondary">
              Pause
            </button>
          </>
        )}

        {snapshot.state === "paused" && (
          <>
            <button onClick={handleResume} className="btn btn-primary">
              Resume
            </button>
          </>
        )}

        {snapshot.state === "ended" && (
          <>
            <button onClick={handleRestart} className="btn btn-primary">
              Restart
            </button>
          </>
        )}
      </div>
    </div>
  );
}
