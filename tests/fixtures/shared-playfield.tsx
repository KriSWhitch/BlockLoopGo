"use client";

import { useMemo, useRef, useState } from "react";
import { GameHost } from "@/playfield/components/GameHost";
import { JumpControl } from "@/controls/components/JumpControl";
import { AccessibilitySettings } from "@/settings/components/AccessibilitySettings";
import { EMPTY_SETTINGS } from "@/settings/settings";
import type { FrameSource } from "@/game/types/simulation";

export function SharedPlayfield() {
  const [offset, setOffset] = useState(0);
  const pose = useRef(0);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const jump = useMemo(() => ({
    inputDown() { pose.current = 0.2; setOffset(pose.current); },
    inputUp() { pose.current = 0; setOffset(pose.current); },
  }), []);
  const source = useMemo<FrameSource>(() => ({
    isActive: () => false,
    update: () => {},
    getFrame: () => ({ ready: false, score: 0, activeElapsedMs: 0, playerAngle: 0,
      radialOffset: pose.current, traveledDegrees: 0, paintIntervals: [], solids: [] }),
    subscribeMotion: () => () => {},
    subscribeReset: () => () => {},
  }), []);
  return (
    <main data-theme={settings.theme} data-high-contrast={settings.highContrast}>
      <h1>Independent playfield</h1>
      <GameHost source={source} onScoreChange={ignoreScore} theme={settings.theme} highContrast={settings.highContrast}
        reducedMotion={settings.reducedMotion ?? false} ready={false} hidden={false} label="Independent canvas" className="fixture-canvas" />
      <p id="jump-instructions">Press Space to move the sample ball.</p>
      <output aria-label="Sample offset">{offset}</output>
      <div style={{ position: "relative", height: 44 }}>
        <JumpControl run={jump} />
      </div>
      <AccessibilitySettings settings={settings} onChange={setSettings} />
    </main>
  );
}

function ignoreScore() {}
