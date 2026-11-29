import * as Phaser from "phaser";
import { OBSTACLE_DETAIL_WIDTH, OBSTACLE_KNOCKOUT_RADIUS } from "@/game/geometry/obstacle-footprint";
import { createFrameClock } from "@/game/motion/frame-clock";
import { createPlayfieldGeometry, projectPoint, TRACK_CENTER_RADIUS, TRACK_WIDTH } from "@/game/geometry/playfield-geometry";
import type { FrameSource, SimulationFrame } from "@/game/types/simulation";
import type { GameSceneConfig, PlayfieldPalette } from "../types/playfield";
import { createTrail, trailStrength } from "./trail";

export class GameScene extends Phaser.Scene {
  private readonly source: FrameSource;
  private palette: PlayfieldPalette;
  private reducedMotion: boolean;
  private readonly onScoreChange: GameSceneConfig["onScoreChange"];
  private readonly frameClock = createFrameClock();
  private lastScore = -1;
  private graphics?: Phaser.GameObjects.Graphics;
  private drawnFrame?: SimulationFrame;
  private readonly trail = createTrail();

  constructor(config: GameSceneConfig) {
    super("GameScene");
    this.source = config.source;
    this.palette = config.palette;
    this.reducedMotion = config.reducedMotion;
    this.onScoreChange = config.onScoreChange;
  }

  create() {
    this.graphics = this.add.graphics();
    this.scale.on("resize", this.draw, this);
    this.game.events.on(Phaser.Core.Events.POST_RENDER, this.reportDrawnFrame, this);
    const unsubscribe = this.source.subscribeMotion((span) => {
      if (!this.reducedMotion) this.trail.append(span);
    });
    const unsubscribeState = this.source.subscribeReset(() => this.trail.clear());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe();
      unsubscribeState();
      this.scale.off("resize", this.draw, this);
      this.game.events.off(Phaser.Core.Events.POST_RENDER, this.reportDrawnFrame, this);
      this.graphics = undefined;
      this.drawnFrame = undefined;
    });
    this.draw();
  }

  setPresentation(palette: PlayfieldPalette, reducedMotion: boolean) {
    this.palette = palette;
    this.reducedMotion = reducedMotion;
    if (reducedMotion) this.trail.clear();
    this.draw();
  }

  update(time: number) {
    const active = this.source.isActive();
    const elapsed = this.frameClock.advance(time, active, this.source.maxActiveFrameDeltaMs?.());
    if (active) this.source.update(elapsed);
    const frame = this.source.getFrame();
    if (active) {
      const { score } = frame;
      if (score !== this.lastScore) {
        this.lastScore = score;
        this.onScoreChange(score);
      }
    } else {
      this.lastScore = -1;
    }
    this.drawFrame(frame);
  }

  private draw() {
    this.drawFrame(this.source.getFrame());
  }

  private reportDrawnFrame() {
    const frame = this.drawnFrame;
    this.drawnFrame = undefined;
    if (frame) this.source.reportVisibleFrame?.(frame.solids.map(({ id }) => id), frame.activeElapsedMs);
  }

  private drawFrame(frame: SimulationFrame) {
    if (!this.graphics) return;
    const graphics = this.graphics;
    const { width, height } = this.scale;
    const geometry = createPlayfieldGeometry({
      width,
      height,
      view: frame.ready ? "ready" : "active",
      playerAngle: frame.playerAngle,
      radialOffset: frame.radialOffset,
    });
    const { x: cx, y: cy } = geometry.center;
    const radius = geometry.trackRadius;
    const trackColor = Phaser.Display.Color.HexStringToColor(this.palette.track).color;
    const surfaceColor = Phaser.Display.Color.HexStringToColor(this.palette.surface).color;
    const outlineColor = Phaser.Display.Color.HexStringToColor(this.palette.outline).color;
    const paintColor = Phaser.Display.Color.HexStringToColor(this.palette.paint).color;
    const obstacleColor = Phaser.Display.Color.HexStringToColor(this.palette.obstacle).color;
    const playerColor = Phaser.Display.Color.HexStringToColor(this.palette.ball).color;

    graphics.clear();
    graphics.fillStyle(surfaceColor);
    graphics.fillRect(0, 0, width, height);
    const ringWidth = radius * TRACK_WIDTH;
    const ringRadius = radius * TRACK_CENTER_RADIUS;
    graphics.lineStyle(ringWidth, trackColor);
    graphics.strokeCircle(cx, cy, ringRadius);
    graphics.lineStyle(ringWidth, paintColor);
    for (const [start, end] of frame.paintIntervals) {
      if (start === 0 && end === 360) graphics.strokeCircle(cx, cy, ringRadius);
      else {
        graphics.beginPath();
        graphics.arc(cx, cy, ringRadius, Phaser.Math.DegToRad(start), Phaser.Math.DegToRad(end), false);
        graphics.strokePath();
      }
    }

    const obstacles = frame.solids.map((solid) => ({
      detail: solid.detail,
      points: solid.points.map((point) => projectPoint(point, geometry.center, radius)),
    }));
    for (const { points } of obstacles) {
      // Knock out the ring behind the obstacle; only the exact polygon is solid.
      const knockout = radius * OBSTACLE_KNOCKOUT_RADIUS;
      graphics.lineStyle(2 * knockout, surfaceColor);
      graphics.fillStyle(surfaceColor);
      for (const [i, point] of points.entries()) {
        const next = points[(i + 1) % points.length];
        graphics.lineBetween(point.x, point.y, next.x, next.y);
        graphics.fillCircle(point.x, point.y, knockout);
      }
    }

    const { x: px, y: py } = geometry.playerPosition;
    if (!this.reducedMotion) {
      const poses = this.trail.samples();
      for (let i = 0; i < poses.length; i++) {
        const strength = trailStrength(frame.activeElapsedMs, poses[i].at);
        const from = projectPoint(poses[i].position, geometry.center, radius);
        const to = poses[i + 1] ? projectPoint(poses[i + 1].position, geometry.center, radius) : geometry.playerPosition;
        const thickness = geometry.ballRadius * strength;
        if (thickness < 0.25) continue;
        graphics.lineStyle(thickness, playerColor, strength * 0.55);
        graphics.lineBetween(from.x, from.y, to.x, to.y);
      }
    }

    graphics.lineStyle(2, outlineColor);
    graphics.strokeCircle(px, py, geometry.ballRadius + 1);
    for (const { detail, points } of obstacles) {
      graphics.fillStyle(obstacleColor);
      graphics.fillPoints(points, true);
      if (outlineColor !== surfaceColor) {
        graphics.lineStyle(detail === "detached" ? 1.5 : 2, outlineColor);
        for (const [index, point] of points.entries()) {
          const next = points[(index + 1) % points.length]!;
          graphics.lineBetween(point.x, point.y, next.x, next.y);
        }
      }
      if (detail === "detached") {
        const [left, nose, right] = points;
        const interior = Phaser.Math.Linear(left.x, right.x, 0.5);
        const center = { x: interior, y: Phaser.Math.Linear(left.y, right.y, 0.5) };
        graphics.lineStyle(radius * OBSTACLE_DETAIL_WIDTH, outlineColor);
        graphics.lineBetween(center.x, center.y, Phaser.Math.Linear(center.x, nose.x, 0.6), Phaser.Math.Linear(center.y, nose.y, 0.6));
      } else {
        const base = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
        const tip = points.length === 3 ? points[2] : { x: (points[2].x + points[3].x) / 2, y: (points[2].y + points[3].y) / 2 };
        graphics.lineStyle(radius * OBSTACLE_DETAIL_WIDTH, outlineColor);
        graphics.lineBetween(Phaser.Math.Linear(base.x, tip.x, 0.2), Phaser.Math.Linear(base.y, tip.y, 0.2),
          Phaser.Math.Linear(base.x, tip.x, 0.48), Phaser.Math.Linear(base.y, tip.y, 0.48));
      }
    }

    graphics.fillStyle(playerColor);
    graphics.fillCircle(px, py, geometry.ballRadius);
    if (process.env.NODE_ENV !== "production") {
      this.game.canvas.dataset.activeMs = String(frame.activeElapsedMs);
    }
    this.drawnFrame = frame;
  }
}
