import { penetrationAt } from "@/game/collision/continuous-contact";
import { BALL_RADIUS } from "@/game/geometry/playfield-geometry";
import { jumpLandingAge, jumpPose, MAX_ASCENT_MS, MIN_ASCENT_MS } from "@/game/motion/motion-spans";
import { MAX_ACTIVE_FRAME_DELTA_MS } from "@/game/motion/frame-clock";
import type { JumpHoldBand, JumpMotion } from "@/game/types/simulation";
import { OBSTACLE_CATALOG, obstacleAngleAt } from "./obstacle-catalog";
import type { PlacedObstacle, ScheduledObstacle } from "../types/endless";
import type { EncounterPattern } from "./patterns";
import { getStandardTierPacing, type EncounterProfile } from "./profiles";

export interface SpeedSegment {
  startsAtMs: number;
  angle: number;
  degreesPerMs: number;
}

interface RouteInput {
  profile: EncounterProfile;
  pattern: EncounterPattern;
  solids: readonly PlacedObstacle[];
  centerMs: number;
  speedPath: readonly SpeedSegment[];
  visibleFromMs?: number;
  trajectoryWindows?: readonly ActionWindow[];
}

export type RouteActionWindow = { openMs: number; closeMs: number; hold: JumpHoldBand };
type ActionWindow = RouteActionWindow;

export interface RouteCertificate {
  profile: EncounterProfile["id"];
  patternId: string;
  revision: 1;
  speedPath: readonly SpeedSegment[];
  solids: readonly ScheduledObstacle[];
  entryMs: number;
  responseEntryMs: number;
  responseDemandMs: number;
  predictedResponseDemandMs: number;
  visibleLeadMs: number;
  tier: number;
  minimumLeadMs: number;
  exitMs: number;
  entryPhase: "grounded";
  exitPhase: "grounded";
  window: ActionWindow | null;
  angularPassageStartMs: number | null;
  orderAnchorMs: number;
  warningDeadlineMs: number;
}

const PAD = 1e-8;
const DEGREES = 180 / Math.PI;
const MIN_TIME_SLICE_MS = 0.125;
const MAX_INTERVALS = 8192;
export const VISIBLE_LEAD_FRAME_GUARD_MS = MAX_ACTIVE_FRAME_DELTA_MS + Math.ceil(1000 / 60);

const playerAngleAt = (segment: SpeedSegment, ms: number) =>
  segment.angle + (ms - segment.startsAtMs) * segment.degreesPerMs;

function angularRange(solid: PlacedObstacle) {
  const { points } = OBSTACLE_CATALOG[solid.variant];
  const angles = points.map(({ x, y }) => Math.atan2(y, x) * DEGREES);
  return { min: Math.min(...angles), max: Math.max(...angles) };
}

function relativeRangeTime(path: readonly SpeedSegment[], solid: PlacedObstacle, target: number): number {
  for (let i = 0; i < path.length; i++) {
    const segment = path[i];
    const offset = segment.angle - obstacleAngleAt(solid, segment.startsAtMs);
    const time = segment.startsAtMs + (target - offset) / (segment.degreesPerMs - solid.degreesPerMs);
    if (time >= segment.startsAtMs && time <= (path[i + 1]?.startsAtMs ?? Infinity)) return time;
  }
  return NaN;
}

function offsetBounds(lo: number, hi: number, window: ActionWindow | null, motion: JumpMotion) {
  if (!window) return [0, 0] as const;
  const firstAge = lo - window.closeMs;
  const lastAge = hi - window.openMs;
  const offset = (age: number, ascentMs: number) => jumpPose(age, { startedAt: 0, ascentMs, motion }).offset;
  // At fixed age the offset is monotone in hold; at fixed hold its only interior maximum is the apex.
  return [
    Math.min(offset(firstAge, window.hold.minMs), offset(lastAge, window.hold.minMs)),
    offset(Math.min(lastAge, Math.max(firstAge, window.hold.maxMs)), window.hold.maxMs),
  ] as const;
}

function proveSolid(
  solid: PlacedObstacle, speedPath: readonly SpeedSegment[], windows: readonly ActionWindow[],
  motion: JumpMotion, entryMs: number, exitMs: number,
): boolean {
  const { points } = OBSTACLE_CATALOG[solid.variant];
  const inner = Math.min(...points.map(({ x }) => x));
  const outer = Math.max(...points.map(({ x, y }) => Math.hypot(x, y)));
  let remaining = MAX_INTERVALS;

  function prove(lo: number, hi: number, segment: SpeedSegment): boolean {
    if (--remaining < 0) return false;
    const bounds = windows.map((window) => offsetBounds(lo, hi, window, motion));
    const minOffset = bounds.length ? Math.min(...bounds.map(([min]) => min)) : 0;
    const maxOffset = bounds.length ? Math.max(...bounds.map(([, max]) => max)) : 0;
    if (1 - minOffset + BALL_RADIUS < inner - PAD || 1 - maxOffset - BALL_RADIUS > outer + PAD) return true;

    const mid = lo + (hi - lo) / 2;
    const angle = playerAngleAt(segment, mid) - obstacleAngleAt(solid, mid);
    const angularReach = (segment.degreesPerMs - solid.degreesPerMs) * (hi - lo) / (2 * DEGREES);
    const motionReach = (maxOffset - minOffset) / 2 + (1 - minOffset) * angularReach;
    if (penetrationAt(angle, (minOffset + maxOffset) / 2, points) + motionReach < -PAD) return true;
    if (hi - lo <= MIN_TIME_SLICE_MS) return false;
    return prove(lo, mid, segment) && prove(mid, hi, segment);
  }

  return speedPath.every((segment, i) => {
    const lo = Math.max(entryMs, segment.startsAtMs);
    const hi = Math.min(exitMs, speedPath[i + 1]?.startsAtMs ?? Infinity);
    return hi <= lo || prove(lo, hi, segment);
  });
}

export function certifyRoute({
  profile, pattern, solids, centerMs, speedPath, visibleFromMs, trajectoryWindows = [],
}: RouteInput): RouteCertificate | null {
  const eligible = profile.patterns.find(({ id }) => id === pattern.id);
  if (!Number.isFinite(centerMs) || !speedPath.length || solids.length < 1 || solids.length > 2 ||
    (profile.id === "simplified" && solids.length !== 1) || !eligible || solids.length !== eligible.solids.length ||
    new Set(solids.map(({ id }) => id)).size !== solids.length ||
    !solids.every((solid, i) => solid.variant === eligible.solids[i].variant &&
      solid.degreesPerMs === eligible.solids[i].rate && [solid.angle, solid.referenceMs, solid.degreesPerMs].every(Number.isFinite) &&
      solid.degreesPerMs >= OBSTACLE_CATALOG[solid.variant].rate[0] && solid.degreesPerMs <= OBSTACLE_CATALOG[solid.variant].rate[1]) ||
    !speedPath.every((segment, i) => [segment.startsAtMs, segment.angle].every(Number.isFinite) &&
      profile.speedDegreesPerMs.includes(segment.degreesPerMs) &&
      (i === 0 || (segment.startsAtMs > speedPath[i - 1].startsAtMs &&
        Math.abs(playerAngleAt(speedPath[i - 1], segment.startsAtMs) - segment.angle) <= PAD)))) return null;

  const centerSegment = speedPath.findLast(({ startsAtMs }) => startsAtMs <= centerMs);
  if (!centerSegment || profile.speedDegreesPerMs.indexOf(centerSegment.degreesPerMs) + 1 < eligible.firstTier) return null;
  const actions = solids.flatMap(({ variant }) => {
    const action = OBSTACLE_CATALOG[variant].action;
    return action ? [action] : [];
  });
  if (actions.length > 1 || (!actions.length && solids.length !== 1)) return null;
  const action = actions[0];
  const scale = profile.responseTimeScale;
  const window = action ? {
    openMs: centerMs - action.startLeadMs[0] * scale,
    closeMs: centerMs - action.startLeadMs[1] * scale,
    hold: { minMs: action.hold.minMs * scale, maxMs: action.hold.maxMs * scale },
  } : null;
  const safeTrajectoryWindows = window ? [...trajectoryWindows, window] : trajectoryWindows;
  if (window && (window.closeMs - window.openMs < profile.minWindowMs ||
    window.hold.minMs < MIN_ASCENT_MS * scale || window.hold.maxMs > MAX_ASCENT_MS * scale)) return null;

  let angularPassageStartMs: number | null = null;
  let firstPossibleContactFromPriorJump = Infinity;
  let firstPossibleContact = Infinity;
  let lastPossibleContact = -Infinity;
  const clearanceTimes: number[] = [];
  for (const solid of solids) {
    const relative = playerAngleAt(centerSegment, centerMs) - obstacleAngleAt(solid, centerMs);
    const turn = Math.round(relative / 360) * 360;
    const { min, max } = angularRange(solid);
    const minimumBallCenterRadius = 1 - MAX_ASCENT_MS * scale * profile.motion.ascentRate;
    if (!(minimumBallCenterRadius > BALL_RADIUS)) return null;
    const reach = Math.asin(BALL_RADIUS / minimumBallCenterRadius) * DEGREES;
    const before = relativeRangeTime(speedPath, solid, turn + min - reach - PAD);
    const after = relativeRangeTime(speedPath, solid, turn + max + reach + PAD);
    if (!(before < after)) return null;
    firstPossibleContactFromPriorJump = Math.min(firstPossibleContactFromPriorJump, before);
    const responseReach = Math.asin(BALL_RADIUS / (1 - (window?.hold.maxMs ?? 0) * profile.motion.ascentRate)) * DEGREES;
    firstPossibleContact = Math.min(firstPossibleContact, relativeRangeTime(speedPath, solid, turn + min - responseReach - PAD));
    lastPossibleContact = Math.max(lastPossibleContact, after);
    clearanceTimes.push(after);
    if (!window) angularPassageStartMs = relativeRangeTime(speedPath, solid, turn + min - responseReach);
  }

  const orderAnchorMs = window?.openMs ?? angularPassageStartMs!;
  const leadReference = window && profile.warningReference === "close" ? window.closeMs : orderAnchorMs;
  const warningDeadlineMs = Math.min(orderAnchorMs, leadReference - profile.warningLeadMs);
  const responseDemandMs = window?.openMs ?? angularPassageStartMs!;
  const responseSpeed = speedPath.findLast(({ startsAtMs }) => startsAtMs <= responseDemandMs)?.degreesPerMs
    ?? speedPath[0]!.degreesPerMs;
  const responseTier = profile.speedDegreesPerMs.indexOf(responseSpeed) + 1;
  if (profile.id === "standard" && responseTier < 1) return null;
  const minimumLeadMs = profile.id === "standard" ? getStandardTierPacing(responseTier).minimumVisibleLeadMs : 0;
  const minimumVisibleLeadMs = minimumLeadMs + (profile.id === "standard" ? VISIBLE_LEAD_FRAME_GUARD_MS : 0);
  const entryMs = Math.min(warningDeadlineMs, firstPossibleContact,
    responseDemandMs - minimumVisibleLeadMs, visibleFromMs ?? Infinity);
  const responseEntryMs = Math.min(window?.openMs ?? Infinity, firstPossibleContactFromPriorJump);
  const exitMs = Math.max(lastPossibleContact, window ? window.closeMs + jumpLandingAge(window.hold.maxMs, profile.motion) : -Infinity);
  if (!Number.isFinite(entryMs) || entryMs < speedPath[0].startsAtMs || entryMs >= exitMs) return null;

  for (const solid of solids) {
    const relative = playerAngleAt(centerSegment, centerMs) - obstacleAngleAt(solid, centerMs);
    const turn = Math.round(relative / 360) * 360;
    const entrySegment = speedPath.findLast(({ startsAtMs }) => startsAtMs <= entryMs)!;
    const exitSegment = speedPath.findLast(({ startsAtMs }) => startsAtMs <= exitMs)!;
    const inbound = playerAngleAt(entrySegment, entryMs) - obstacleAngleAt(solid, entryMs);
    const outbound = playerAngleAt(exitSegment, exitMs) - obstacleAngleAt(solid, exitMs);
    // Keep the entire certified lifetime away from adjacent revolutions.
    if ((visibleFromMs === undefined && (inbound <= turn - 180 || outbound >= turn + 180)) ||
      !proveSolid(solid, speedPath, safeTrajectoryWindows, profile.motion, entryMs, exitMs)) return null;
  }

  return { profile: profile.id, patternId: pattern.id, revision: 1, speedPath: speedPath.map((segment) => ({ ...segment })),
    solids: solids.map((solid, i) => ({ ...solid, visibleFromMs: entryMs, visibleUntilMs: clearanceTimes[i],
      scheduledVisibleFromMs: entryMs, predictedResponseDemandMs: responseDemandMs, responseDemandMs,
      visibleLeadMs: responseDemandMs - entryMs, tier: responseTier, minimumLeadMs })),
    entryMs, responseEntryMs, responseDemandMs, predictedResponseDemandMs: responseDemandMs,
    visibleLeadMs: responseDemandMs - entryMs, tier: responseTier, minimumLeadMs,
    exitMs, entryPhase: "grounded", exitPhase: "grounded", window,
    angularPassageStartMs, orderAnchorMs, warningDeadlineMs };
}

export function extendRouteVisibility(
  certificate: RouteCertificate,
  profile: EncounterProfile,
  visibleFromMs: number,
  trajectoryWindows: readonly ActionWindow[] = [],
): RouteCertificate | null {
  const pattern = profile.patterns.find(({ id }) => id === certificate.patternId);
  if (!pattern || !Number.isFinite(visibleFromMs)) return null;
  const solids = certificate.solids.map(({ id, variant, angle, referenceMs, degreesPerMs }) =>
    ({ id, variant, angle, referenceMs, degreesPerMs }));
  return certifyRoute({
    profile, pattern, solids, centerMs: solids[0].referenceMs, speedPath: certificate.speedPath,
    visibleFromMs, trajectoryWindows,
  });
}

export function canFollow(previous: RouteCertificate, next: RouteCertificate): boolean {
  return previous.profile === next.profile && previous.revision === next.revision &&
    previous.exitMs <= (next.profile === "simplified" ? next.entryMs : next.responseEntryMs);
}
