"use client";

import { useEffect, useRef, useState } from "react";
import type { GameHostProps } from "../types/playfield";
import { getPlayfieldPalette } from "../rendering/palettes";

export function GameHost({ source, onScoreChange, reducedMotion, theme, highContrast, ready, hidden, className, label }: GameHostProps) {
  const [canvasReady, setCanvasReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<import("../rendering/GameScene").GameScene | null>(null);

  useEffect(() => {
    let active = true;
    let observer: ResizeObserver | undefined;
    let game: import("phaser").Game | undefined;
    async function mountGame() {
      const container = containerRef.current;
      if (!container) return;
      const [Phaser, { GameScene }] = await Promise.all([import("phaser"), import("../rendering/GameScene")]);
      if (!active) return;
      const palette = getPlayfieldPalette(container);
      const scene = new GameScene({ source, palette, reducedMotion, onScoreChange });
      sceneRef.current = scene;
      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: container,
        backgroundColor: palette.surface,
        transparent: false,
        canvasStyle: "display:block;width:100%;height:100%",
        scale: { mode: Phaser.Scale.RESIZE, width: 640, height: 360 },
        render: { antialias: true, pixelArt: false },
        audio: { noAudio: true },
        scene: [scene],
      });
      observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) game?.scale.setParentSize(width, height);
      });
      observer.observe(container);
      setCanvasReady(true);
    }
    void mountGame();
    return () => {
      active = false;
      observer?.disconnect();
      game?.destroy(true);
      sceneRef.current = null;
    };
  }, [onScoreChange, source]);

  useEffect(() => {
    if (!sceneRef.current || !containerRef.current) return;
    sceneRef.current.setPresentation(getPlayfieldPalette(containerRef.current), reducedMotion);
  }, [source, theme, highContrast, reducedMotion, canvasReady]);

  return (
    <div className={className} data-ready={ready} ref={containerRef} role="img" aria-label={label} aria-hidden={hidden}>
      {!canvasReady && <p className="absolute inset-x-0 top-[45%] m-0 text-center text-[var(--muted)]">Preparing playfield...</p>}
    </div>
  );
}