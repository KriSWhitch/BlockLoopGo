import { describe, expect, it } from "vitest";
import { OBSTACLE_VISUAL_PADDING } from "@/game/geometry/obstacle-footprint";
import { sweptSeparation } from "@/game/geometry/swept-separation";
import { OBSTACLE_CATALOG } from "@/modes/endless/rules/obstacle-catalog";
import { hasSeparatedObstacles, obstaclePairSeparation } from "@/modes/endless/rules/obstacle-separation";
import { crossingAircraft, separationPlacement } from "../fixtures/obstacle-separation";

describe("continuous obstacle separation", () => {
  it("detects contact between clear endpoints, across the seam", () => {
    const [a, b] = crossingAircraft;
    expect(obstaclePairSeparation(a, { ...b, visibleUntilMs: 1 }, 0, 0)).toBe("separated");
    expect(obstaclePairSeparation(a, { ...b, visibleFromMs: 999 }, 0, 0)).toBe("separated");
    expect(obstaclePairSeparation(a, b, 0, 0)).toBe("conflict");
    expect(obstaclePairSeparation(b, a, 0, 0)).toBe("conflict");
  });

  it("ignores adjacent lifetimes, but never merges duplicate IDs", () => {
    const a = separationPlacement("a", "spire", 0);
    const b = separationPlacement("b", "spire", 0, 0, 1000, 2000);
    expect(hasSeparatedObstacles([a, b], 0, OBSTACLE_VISUAL_PADDING)).toBe(true);
    expect(hasSeparatedObstacles([a, { ...b, id: "a" }], 0, 0)).toBe(false);
  });

  it("treats containment and exact edge contact as conflicts at equal rates", () => {
    const square = (x: number, y: number, side: number) => ({
      degreesPerMs: 0,
      maxRadius: Math.hypot(x + side, y + side),
      pointsAt: () => [{ x, y }, { x: x + side, y }, { x: x + side, y: y + side }, { x, y: y + side }],
    });
    const outer = square(0, 0, 2);
    expect(sweptSeparation(outer, square(0.5, 0.5, 1), 0, 1, 0)).toBe("conflict");
    expect(sweptSeparation(outer, square(2, 0.5, 1), 0, 1, 0)).toBe("conflict");
    expect(sweptSeparation(outer, square(2.01, 0.5, 1), 0, 1, 0)).toBe("separated");
  });

  it("does not accept an interval after exhausting the subdivision budget", () => {
    const a = { maxRadius: 2, degreesPerMs: 0,
      pointsAt: () => [{ x: 1, y: 0 }, { x: 1.01, y: 0 }, { x: 1, y: 0.01 }] };
    const b = { maxRadius: 2, degreesPerMs: 360,
      pointsAt: (t: number) => {
        const c = Math.cos(t * 2 * Math.PI), s = Math.sin(t * 2 * Math.PI);
        return [{ x: 1.02, y: 0 }, { x: 1.03, y: 0 }, { x: 1.02, y: 0.01 }]
          .map(({ x, y }) => ({ x: x * c - y * s, y: x * s + y * c }));
      } };
    expect(sweptSeparation(a, b, 0, 1024, 0)).toBe("unproven");
  });

  it("covers every catalog pairing in both argument orders", () => {
    for (const a of Object.keys(OBSTACLE_CATALOG) as (keyof typeof OBSTACLE_CATALOG)[]) {
      for (const b of Object.keys(OBSTACLE_CATALOG) as (keyof typeof OBSTACLE_CATALOG)[]) {
        const first = separationPlacement("a", a, 0, OBSTACLE_CATALOG[a].rate[0]);
        const second = separationPlacement("b", b, 180, OBSTACLE_CATALOG[b].rate[0]);
        expect(obstaclePairSeparation(first, second, 0, OBSTACLE_VISUAL_PADDING)).toBe("separated");
        const aligned = { ...second, angle: 0, visibleUntilMs: 0.001 };
        const radial = (variant: typeof a) => {
          const x = OBSTACLE_CATALOG[variant].points.map((point) => point.x);
          return [Math.min(...x), Math.max(...x)];
        };
        const [loA, hiA] = radial(a), [loB, hiB] = radial(b);
        const intersects = Math.max(loA, loB) <= Math.min(hiA, hiB);
        expect(obstaclePairSeparation(first, aligned, 0, 0)).toBe(intersects ? "conflict" : "separated");
      }
    }
  });
});
