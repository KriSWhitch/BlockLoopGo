"use client";

import { useEffect, useRef } from "react";
import { RunPanel } from "./RunPanel";

export function GameHost() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Phaser will be initialized by RunPanel when needed
  // For now, we just render the control panel

  return (
    <div ref={containerRef} className="game-host" aria-label="Game playfield">
      <RunPanel />
    </div>
  );
}