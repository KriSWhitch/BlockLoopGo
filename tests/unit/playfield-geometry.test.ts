import { describe, expect, it } from "vitest";
import { createPlayfieldGeometry, fitPlayfield, obstacleOutline, TRACK_INNER_RADIUS } from "@/modes/endless/rules/legacy-obstacle-geometry";
import { BALL_RADIUS, createPlayfieldGeometry as projectPlayfield } from "@/game/geometry/playfield-geometry";

const viewports = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

describe("playfield geometry", () => {
  it("projects the same fixed ball radius on the track and at every hold height", () => {
    for (const viewport of viewports) {
      for (const radialOffset of [0, 0.192, 0.2992, 0.4064]) {
        const { ballRadius, trackRadius, playerPosition, center } = projectPlayfield({
          ...viewport, view: "active", playerAngle: 359.8, radialOffset,
        });
        expect(ballRadius / trackRadius).toBeCloseTo(BALL_RADIUS, 12);
        expect(Math.hypot(playerPosition.x - center.x, playerPosition.y - center.y) / trackRadius)
          .toBeCloseTo(1 - radialOffset, 12);
      }
    }
  });

  it.each(["low-barrier", "tall-barrier"] as const)("anchors the %s on the inner ring tangent", (pattern) => {
    const points = obstacleOutline(pattern, 0);
    expect(points[0].x).toBe(TRACK_INNER_RADIUS);
    expect(points[1].x).toBe(TRACK_INNER_RADIUS);
    expect(points.slice(2).every(({ x }) => x < TRACK_INNER_RADIUS)).toBe(true);
  });

  it("fits a translated, uniformly scaled solid extent into the limiting axis", () => {
    const bounds = { left: 20, right: 520, top: 50, bottom: 350 };
    expect(fitPlayfield(bounds, 1.25)).toEqual({ center: { x: 270, y: 200 }, trackRadius: 120 });
    expect(fitPlayfield(bounds, 1.25, 100).trackRadius).toBe(100);
    expect(() => fitPlayfield({ ...bounds, bottom: 50 }, 1.25)).toThrow(RangeError);
  });

  it("keeps the player displacement in the model's track-radius units", () => {
    const geometry = createPlayfieldGeometry({
      width: 390,
      height: 844,
      view: "active",
      playerAngle: 45,
      radialOffset: 0.192,
    });
    const playerDistance = Math.hypot(
      geometry.playerPosition.x - geometry.center.x,
      geometry.playerPosition.y - geometry.center.y,
    );

    expect(geometry.trackRadius - playerDistance).toBeCloseTo(0.192 * geometry.trackRadius, 8);
  });

  it("aligns both barrier shapes with eight radial/tangent positions and fits the field", () => {
    for (const viewport of viewports) {
      for (const patternId of ["low-barrier", "tall-barrier"] as const) {
        for (let index = 0; index < 8; index++) {
          const angle = index * 45;
          const geometry = createPlayfieldGeometry({
            ...viewport,
            view: "active",
            playerAngle: angle,
            radialOffset: 0,
            barrier: { patternId, trackAngle: angle, clearanceInTrackRadii: patternId === "low-barrier" ? 0.064 : 0.2 },
          });
          const footprint = geometry.barrierFootprint;
          expect(footprint).not.toBeNull();
          expect(footprint?.points).toHaveLength(patternId === "low-barrier" ? 3 : 4);
          for (const point of footprint!.points) {
            expect(point.x).toBeGreaterThanOrEqual(0);
            expect(point.x).toBeLessThanOrEqual(viewport.width);
            expect(point.y).toBeGreaterThanOrEqual(0);
            expect(point.y).toBeLessThanOrEqual(viewport.height);
          }
        }
      }
    }
  });

  it("makes ball/barrier edges tangent at the unchanged threshold and overlap below it", () => {
    const viewport = { width: 844, height: 390 };
    for (const clearance of [0.064, 0.2]) {
      const geometry = createPlayfieldGeometry({
        ...viewport,
        view: "active",
        playerAngle: 0,
        radialOffset: clearance,
        barrier: { patternId: clearance < 0.1 ? "low-barrier" : "tall-barrier", trackAngle: 0, clearanceInTrackRadii: clearance },
      });
      const barrier = geometry.barrierFootprint!;
      const edgeGap = (radialOffset: number) =>
        barrier.innerRadius - (geometry.trackRadius - radialOffset * geometry.trackRadius + geometry.ballRadius);

      expect(edgeGap(clearance)).toBeCloseTo(0, 10);
      expect(edgeGap(clearance - 0.001)).toBeCloseTo(-0.001 * geometry.trackRadius, 10);
      expect(geometry.ballRadius).toBeLessThan(clearance * geometry.trackRadius);
    }
  });

  it("fits the same solids at different scales into the reserved canvas slots", () => {
    const radii = [[366, 732], [820, 290], [1416, 788]].map(([width, height]) =>
      createPlayfieldGeometry({ width, height, view: "active", playerAngle: 0, radialOffset: 0 }).trackRadius);
    expect(radii[1]).toBeLessThan(radii[0]);
    expect(radii[0]).toBeLessThan(radii[2]);
  });
});
