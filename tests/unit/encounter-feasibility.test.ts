import { describe, expect, it } from "vitest";
import { getRecommendedJumpWindow } from "@/modes/endless/rules/cues";
import { findContact } from "@/game/collision/continuous-contact";
import { getTierConfig } from "@/modes/endless/rules/encounters";
import { MAX_ASCENT_MS, MIN_ASCENT_MS, nextMotionSpan } from "@/game/motion/motion-spans";
import { createPaintCycle } from "@/modes/endless/run/paint-cycle";
import { obstacleAngularReach, obstacleOutline } from "@/modes/endless/rules/legacy-obstacle-geometry";
import { getStandardTierPacing, STANDARD_PROFILE } from "@/modes/endless/rules/profiles";
import { STANDARD_PATTERNS } from "@/modes/endless/rules/patterns";
import { certifyRoute, canFollow } from "@/modes/endless/rules/route-certificates";
import { evaluatePlacedObstacle, OBSTACLE_CATALOG, placeObstacle } from "@/modes/endless/rules/obstacle-catalog";
import { jumpPose } from "@/game/motion/motion-spans";

describe("production barrier approaches", () => {
  it("leaves a grounded lane at the bird but confirms a hit midway through an airborne pass", () => {
    const speed = 0.32 * 360 / 1000;
    for (const centerAngle of [0, 90, 180, 270, 360]) {
      const polygon = obstacleOutline("bird", centerAngle);
      const angleAt = (at: number) => centerAngle + (at - 300) * speed;
      const grounded = nextMotionSpan(200, 400, null, angleAt, 5, 0);
      expect(findContact(grounded, polygon)).toBeNull();
      const airborne = nextMotionSpan(200, 400, { startedAt: 50, ascentMs: MAX_ASCENT_MS }, angleAt, 5, 0);
      expect(findContact(airborne, polygon)?.confirmedAtMs).toBeLessThan(350);
    }
  });

  it("finds two real paint completions for the candidate mixed tier-five spacing", () => {
    const speed = 0.32 * 360 / 1000;
    const angleAt = (at: number) => speed * at;
    const cycle = createPaintCycle();
    const spacing = 0.4 * 360 / speed;
    const patterns = ["low-barrier", "bird", "tall-barrier", "bird"] as const;
    let start = 0;
    let completions = 0;
    for (let index = 0; index < 32; index++) {
      const pattern = patterns[index % patterns.length];
      const center = spacing * (index + 1);
      const end = center + spacing / 2;
      const jump = pattern === "bird" ? null : {
        startedAt: center - (pattern === "low-barrier" ? 240 : 480),
        ascentMs: pattern === "low-barrier" ? MIN_ASCENT_MS : MAX_ASCENT_MS,
      };
      const polygon = obstacleOutline(pattern, angleAt(center));
      while (start < end) {
        const trajectory = jump && start >= jump.startedAt ? jump : null;
        const limit = jump && start < jump.startedAt ? jump.startedAt : end;
        const span = nextMotionSpan(start, limit, trajectory, angleAt, 5, 0);
        expect(findContact(span, polygon)).toBeNull();
        completions += cycle.advance(span).length;
        start = span.endMs;
      }
    }
    expect(completions).toBeGreaterThanOrEqual(2);
  });

  it("can warn in order and leave the bird approach grounded on either side of a tall barrier", () => {
    const speed = 0.32 * 360 / 1000;
    const spacing = 0.4 * 360 / speed;
    const barrierClear = obstacleAngularReach("tall-barrier") / speed;
    const birdClear = obstacleAngularReach("bird") / speed;
    const window = getRecommendedJumpWindow("tall-barrier");
    const descentEnds = nextMotionSpan(MAX_ASCENT_MS, Infinity, { startedAt: 0, ascentMs: MAX_ASCENT_MS }, () => 0, 5, 0).endMs;
    expect(spacing - birdClear).toBeGreaterThanOrEqual(window.opensAtLeadMs);
    expect(spacing - birdClear - window.closesAtLeadMs).toBeGreaterThanOrEqual(200);
    expect(spacing - birdClear).toBeGreaterThan(descentEnds - window.closesAtLeadMs);
    expect(spacing - barrierClear).toBeGreaterThan(birdClear);
  });

  for (const tier of [1, 2, 3, 4, 5]) {
    it.each(["low-barrier", "tall-barrier"] as const)("clears the advertised %s approach at tier " + tier, (pattern) => {
      const speed = getTierConfig(tier).turnsPerSecond * 360 / 1000;
      const center = 2000;
      const angleAt = (at: number) => speed * (at - center);
      const reachMs = obstacleAngularReach(pattern) / speed;
      const polygon = obstacleOutline(pattern, 0);
      const { opensAtLeadMs, closesAtLeadMs } = getRecommendedJumpWindow(pattern);
      const ascentMs = pattern === "low-barrier" ? MIN_ASCENT_MS : MAX_ASCENT_MS;

      expect(opensAtLeadMs - closesAtLeadMs).toBeGreaterThanOrEqual(100);
      for (let lead = closesAtLeadMs; lead <= opensAtLeadMs; lead++) {
        const startedAt = center - lead;
        const end = center + reachMs;
        let at = Math.min(startedAt, center - reachMs);
        while (at < end) {
          const span = nextMotionSpan(at, end, at < startedAt ? null : { startedAt, ascentMs }, angleAt, tier, 0);
          const tested = at < startedAt && span.endMs > startedAt
            ? nextMotionSpan(at, startedAt, null, angleAt, tier, 0)
            : span;
          // A start between two probes shifts radial position by at most half a
          // millisecond at the maximum radial speed. Require that clearance too.
          expect(findContact(tested, polygon, 0.000527), `start lead ${lead} ms`).toBeNull();
          at = tested.endMs;
        }
      }
    });
  }
});

describe("Standard certified routes", () => {
  const centerMs = 3000;
  const centerAngle = 359.8;

  it("uses a broad outer Tower structure above a narrower inner support", () => {
    const tower = OBSTACLE_CATALOG.tower.points;
    const widthAt = (radius: number) => {
      const ys = tower.filter(({ x }) => Math.abs(x - radius) < 1e-8).map(({ y }) => y);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(widthAt(0.888)).toBeCloseTo(0.03, 8);
    expect(widthAt(0.94)).toBeCloseTo(0.058, 8);
  });

  for (const tier of [1, 2, 3, 4, 5]) {
    it(`certifies the full hold/start envelope for every tier ${tier} pattern`, () => {
      const speed = STANDARD_PROFILE.speedDegreesPerMs[tier - 1];
      const angleAt = (at: number) => centerAngle + (at - centerMs) * speed;
      const eligible = STANDARD_PATTERNS.filter((pattern) => pattern.firstTier <= tier);
      expect(eligible.length).toBeGreaterThan(0);
      for (const pattern of eligible) {
        const solids = pattern.solids.map(({ variant, rate }, index) =>
          placeObstacle(`${pattern.id}-${index}`, variant, centerAngle, centerMs, rate));
        const route = certifyRoute({ profile: STANDARD_PROFILE, pattern, solids, centerMs,
          speedPath: [{ startsAtMs: 0, angle: angleAt(0), degreesPerMs: speed }] });
        expect(route, pattern.id).not.toBeNull();
        if (!route) continue;
        expect(route.solids.map(({ id }) => id)).toEqual(solids.map(({ id }) => id));
        expect(route.solids.every(({ visibleFromMs, visibleUntilMs }) =>
          visibleFromMs <= route.warningDeadlineMs && visibleUntilMs > centerMs && visibleUntilMs <= route.exitMs)).toBe(true);
        const pacing = getStandardTierPacing(tier);
        expect(route.visibleLeadMs).toBeGreaterThanOrEqual(pacing.minimumVisibleLeadMs);
        expect(route.solids.every((solid) => solid.responseDemandMs === route.responseDemandMs &&
          solid.visibleLeadMs >= pacing.minimumVisibleLeadMs)).toBe(true);
        if (route.window) {
          const { openMs, closeMs, hold } = route.window;
          expect(closeMs - openMs).toBeGreaterThanOrEqual(100);
          for (const startMs of [openMs, closeMs]) for (const holdMs of [hold.minMs, hold.maxMs]) {
            for (let at = route.entryMs; at <= route.exitMs; at += 0.5) {
              const pose = jumpPose(at, at < startMs ? null : { startedAt: startMs, ascentMs: holdMs, motion: STANDARD_PROFILE.motion });
              for (const solid of solids) {
                const polygon = evaluatePlacedObstacle(solid, at).points;
                const probe = nextMotionSpan(at, at + 0.001, null, angleAt, tier, 0);
                expect(findContact({ ...probe, startOffset: pose.offset, endOffset: pose.offset }, polygon), `${pattern.id} at ${at}`).toBeNull();
              }
            }
          }
        } else {
          expect(route.angularPassageStartMs).toBeLessThan(centerMs);
          expect(route.angularPassageStartMs! - route.warningDeadlineMs).toBe(200);
        }
      }
    });
  }

  it("rejects an overlapping approach in both orders and accepts a common grounded exit", () => {
    const make = (id: string, center: number) => {
      const pattern = STANDARD_PATTERNS.find((item) => item.id === id)!;
      const speed = STANDARD_PROFILE.speedDegreesPerMs[4];
      return certifyRoute({ profile: STANDARD_PROFILE, pattern, centerMs: center,
        speedPath: [{ startsAtMs: 0, angle: 0, degreesPerMs: speed }],
        solids: pattern.solids.map(({ variant, rate }) => placeObstacle(variant, variant, center * speed, center, rate)) });
    };
    const kiosk = make("kiosk", 3000)!;
    const aircraft = make("mid-aircraft", 3000)!;
    expect(canFollow(kiosk, aircraft)).toBe(false);
    expect(canFollow(aircraft, kiosk)).toBe(false);
    expect(canFollow(kiosk, make("mid-aircraft", 4800)!)).toBe(true);
    expect(canFollow(aircraft, make("kiosk", 4800)!)).toBe(true);
    expect(make("kiosk-high", 3000)?.window).not.toBeNull();
  });

  it.each([["mid-aircraft", 95], ["mid-aircraft", 360], ["high-aircraft", 95], ["high-aircraft", 360]] as const)(
    "uses independent angular passage for %s at %s degrees across a tier boundary", (variant, centerAngle) => {
      const pattern = STANDARD_PATTERNS.find(({ id }) => id === variant)!;
      const rate = pattern.solids[0].rate;
      const centerMs = 3000;
      const [oldSpeed, speed] = STANDARD_PROFILE.speedDegreesPerMs.slice(3);
      const changeMs = centerMs - 20;
      const changeAngle = centerAngle - 20 * speed;
      const solid = placeObstacle(variant, variant, centerAngle, centerMs, rate);
      const speedPath = [
        { startsAtMs: 0, angle: changeAngle - oldSpeed * changeMs, degreesPerMs: oldSpeed },
        { startsAtMs: changeMs, angle: changeAngle, degreesPerMs: speed },
      ];
      // The leading vertex ray meets the ball tangent on the inbound, pre-transition segment.
      const leadingRay = Math.min(...OBSTACLE_CATALOG[variant].points.map(({ x, y }) => Math.atan2(y, x)));
      const ballTangent = Math.asin(0.056);
      const relativeAtChange = -20 * (speed - rate);
      const expected = changeMs + ((leadingRay - ballTangent) * 180 / Math.PI - relativeAtChange) / (oldSpeed - rate);
      expect(expected).toBeLessThan(changeMs);
      const route = certifyRoute({ profile: STANDARD_PROFILE, pattern, solids: [solid], centerMs, speedPath })!;
      expect(route).not.toBeNull();
      expect(route.angularPassageStartMs).toBeCloseTo(expected, 9);
      expect(expected - route.warningDeadlineMs).toBeCloseTo(200, 9);
      expect(route.window).toBeNull();
      expect(certifyRoute({ profile: STANDARD_PROFILE, pattern, solids: [solid], centerMs,
        speedPath: [speedPath[0], { ...speedPath[1], angle: changeAngle + 0.1 }] })).toBeNull();
    },
  );

  it("rejects a matching compound whose changed relative placement invalidates the jump", () => {
    const pattern = STANDARD_PATTERNS.find(({ id }) => id === "kiosk-high")!;
    const speed = STANDARD_PROFILE.speedDegreesPerMs[4];
    const solids = pattern.solids.map(({ variant, rate }) => placeObstacle(variant, variant,
      centerAngle + (variant === "kiosk" ? -12 : 0), centerMs, rate));
    expect(certifyRoute({ profile: STANDARD_PROFILE, pattern, solids, centerMs,
      speedPath: [{ startsAtMs: 0, angle: centerAngle - centerMs * speed, degreesPerMs: speed }] })).toBeNull();
  });

  it("does not accept an unknown pattern or an unapproved aircraft rate", () => {
    const pattern = STANDARD_PATTERNS.find(({ id }) => id === "mid-aircraft")!;
    const speed = STANDARD_PROFILE.speedDegreesPerMs[4];
    const input = {
      profile: STANDARD_PROFILE, pattern, centerMs,
      speedPath: [{ startsAtMs: 0, angle: centerAngle - centerMs * speed, degreesPerMs: speed }],
      solids: [placeObstacle("mid", "mid-aircraft", centerAngle, centerMs, -0.02)],
    };
    expect(certifyRoute(input)).toBeNull();
    expect(certifyRoute({ ...input, pattern: { ...pattern, id: "unknown" },
      solids: [placeObstacle("mid", "mid-aircraft", centerAngle, centerMs, pattern.solids[0].rate)] })).toBeNull();
  });
});
