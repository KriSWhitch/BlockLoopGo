import Phaser from "phaser";
import { Run } from "./run";

export interface GameSceneConfig {
  run: Run;
  palette: {
    ink: string;
    muted: string;
    paper: string;
    surface: string;
    track: string;
    accent: string;
    focus: string;
  };
  onStateChanged?: (state: string) => void;
  onObstacleWarning?: (pattern: string, response: string) => void;
  onCollision?: (finalScore: number) => void;
}

const TRACK_INNER_RADIUS = 60;
const TRACK_OUTER_RADIUS = 180;
const PLAYER_RADIUS = 15;

export class GameScene extends Phaser.Scene {
  private run: Run;
  private palette: GameSceneConfig["palette"];
  private onStateChanged?: (state: string) => void;
  private onObstacleWarning?: (pattern: string, response: string) => void;
  private onCollision?: (finalScore: number) => void;

  private trackGraphics?: Phaser.GameObjects.Graphics;
  private playerGraphics?: Phaser.GameObjects.Graphics;
  private obstacleGraphics?: Phaser.GameObjects.Graphics;

  constructor(config: GameSceneConfig) {
    super("GameScene");
    this.run = config.run;
    this.palette = config.palette;
    this.onStateChanged = config.onStateChanged;
    this.onObstacleWarning = config.onObstacleWarning;
    this.onCollision = config.onCollision;
  }

  create(): void {
    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Create graphics layers
    this.trackGraphics = this.add.graphics();
    this.playerGraphics = this.add.graphics();
    this.obstacleGraphics = this.add.graphics();

    // Start the run
    this.run.start();

    // Trigger state change event
    if (this.onStateChanged) {
      this.onStateChanged(this.run.getState());
    }

    // Draw the track
    this.drawTrack(centerX, centerY);
  }

  update(_time: number, deltaTime: number): void {
    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Update the run model with elapsed time
    // In a real implementation, we'd accumulate time properly
    // For now, we just call update with a fixed delta
    this.run.update(deltaTime);

    // Clear graphics and redraw
    if (this.playerGraphics) {
      this.playerGraphics.clear();
      this.drawPlayer(centerX, centerY);
    }

    if (this.obstacleGraphics) {
      this.obstacleGraphics.clear();
      this.drawObstacles(centerX, centerY);
    }
  }

  private drawTrack(centerX: number, centerY: number): void {
    if (!this.trackGraphics) return;

    const graphics = this.trackGraphics;
    graphics.clear();

    // Draw the circular track
    graphics.lineStyle(3, Phaser.Display.Color.HexStringToColor(this.palette.track).color);
    graphics.strokeCircleShape(new Phaser.Geom.Circle(centerX, centerY, TRACK_OUTER_RADIUS));

    // Draw inner circle
    graphics.lineStyle(2, Phaser.Display.Color.HexStringToColor(this.palette.muted).color);
    graphics.strokeCircleShape(new Phaser.Geom.Circle(centerX, centerY, TRACK_INNER_RADIUS));
  }

  private drawPlayer(centerX: number, centerY: number): void {
    if (!this.playerGraphics) return;

    const graphics = this.playerGraphics;
    const angle = this.run.getPlayerAngle();
    const radialOffset = this.run.getPlayerRadialOffset();

    // Calculate player position on the track
    const trackRadius = (TRACK_INNER_RADIUS + TRACK_OUTER_RADIUS) / 2;
    const radius = trackRadius - radialOffset * 20; // Scale radial offset for visibility

    const angleRad = Phaser.Math.DegToRad(angle);
    const playerX = centerX + Math.cos(angleRad) * radius;
    const playerY = centerY + Math.sin(angleRad) * radius;

    // Draw the player as a circle
    graphics.fillStyle(Phaser.Display.Color.HexStringToColor(this.palette.accent).color);
    graphics.fillCircleShape(new Phaser.Geom.Circle(playerX, playerY, PLAYER_RADIUS));

    // Draw an outline
    graphics.lineStyle(2, Phaser.Display.Color.HexStringToColor(this.palette.ink).color);
    graphics.strokeCircleShape(new Phaser.Geom.Circle(playerX, playerY, PLAYER_RADIUS));
  }

  private drawObstacles(_centerX: number, _centerY: number): void {
    if (!this.obstacleGraphics) return;

    const graphics = this.obstacleGraphics;
    // This would draw obstacles based on the game state
    // For now, just a placeholder
  }
}
