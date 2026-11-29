import { planWarningPublications } from "./cues";
import { checkTierFivePacing } from "./encounters";
import { OBSTACLE_CATALOG, placeObstacle } from "./obstacle-catalog";
import { getStandardCadenceTarget, getStandardTierPacing, type EncounterProfile } from "./profiles";
import {
  canFollow, certifyRoute, extendRouteVisibility, VISIBLE_LEAD_FRAME_GUARD_MS,
  type RouteCertificate, type SpeedSegment,
} from "./route-certificates";
import type { CadenceScheduleState, EncounterResponsePoint, PacingAnchor } from "../types/endless";

export interface ScheduleClock {
  activeMs: number;
  ordinaryMs: number;
  angle: number;
  ordinaryAngle: number;
  excludedUntil: number;
  tierFloor: number;
}

export interface CertifiedCue {
  kind: "warning" | "opening" | "near";
  encounterId: number;
  approachRevision: number;
  atMs: number;
  certificate: RouteCertificate;
}

interface Approach {
  id: number;
  creationSequence: number;
  approachRevision: number;
  certificate: RouteCertificate;
  warningAtMs: number;
  warned: boolean;
  opened: boolean;
  near: boolean;
}

export function makeSpeedPath(profile: EncounterProfile, clock: ScheduleClock): SpeedSegment[] {
  const tier = Math.max(clock.tierFloor, profile.survivalThresholds.findLastIndex((points) => points * 100 <= clock.ordinaryMs) + 1);
  const path: SpeedSegment[] = [{ startsAtMs: clock.activeMs, angle: clock.angle, degreesPerMs: profile.speedDegreesPerMs[tier - 1] }];
  for (let index = tier; index < profile.speedDegreesPerMs.length; index++) {
    const startsAtMs = Math.max(clock.activeMs, clock.excludedUntil) + profile.survivalThresholds[index] * 100 - clock.ordinaryMs;
    path.push({ startsAtMs, angle: angleOnPath(path, startsAtMs), degreesPerMs: profile.speedDegreesPerMs[index] });
  }
  return path;
}

export function angleOnPath(path: readonly SpeedSegment[], atMs: number): number {
  const segment = path.findLast(({ startsAtMs }) => startsAtMs <= atMs) ?? path[0];
  return segment.angle + (atMs - segment.startsAtMs) * segment.degreesPerMs;
}

function ordinaryTravelAt(clock: ScheduleClock, path: readonly SpeedSegment[], atMs: number): number {
  const ordinaryStartMs = Math.max(clock.activeMs, clock.excludedUntil);
  if (atMs <= ordinaryStartMs) return clock.ordinaryAngle;
  return clock.ordinaryAngle + angleOnPath(path, atMs) - angleOnPath(path, ordinaryStartMs);
}

function timeAtOrdinaryTravel(
  clock: ScheduleClock,
  path: readonly SpeedSegment[],
  travelDegrees: number,
): number {
  const ordinaryStartMs = Math.max(clock.activeMs, clock.excludedUntil);
  if (travelDegrees <= clock.ordinaryAngle) return ordinaryStartMs;
  const targetAngle = angleOnPath(path, ordinaryStartMs) + travelDegrees - clock.ordinaryAngle;
  for (let index = 0; index < path.length; index++) {
    const segment = path[index]!;
    const next = path[index + 1];
    const segmentEndAngle = next ? angleOnPath(path, next.startsAtMs) : Infinity;
    if (targetAngle >= segment.angle && targetAngle <= segmentEndAngle) {
      return segment.startsAtMs + (targetAngle - segment.angle) / segment.degreesPerMs;
    }
  }
  return Infinity;
}

function tierAt(path: readonly SpeedSegment[], profile: EncounterProfile, atMs: number): number {
  const speed = path.findLast(({ startsAtMs }) => startsAtMs <= atMs)?.degreesPerMs;
  return speed === undefined ? 0 : profile.speedDegreesPerMs.indexOf(speed) + 1;
}

function validResponsePoints(points: readonly EncounterResponsePoint[]): boolean {
  const ordered = [...points].sort((a, b) => a.responseTravelDegrees - b.responseTravelDegrees);
  if (ordered.length && ordered[0]!.responseTravelDegrees > 360) return false;
  for (let index = 1; index < ordered.length; index++) {
    if (ordered[index]!.responseTravelDegrees - ordered[index - 1]!.responseTravelDegrees >= 360) return false;
  }
  for (let end = 0; end < ordered.length; end++) {
    const endAngle = ordered[end]!.responseTravelDegrees;
    let count = 0;
    for (let start = end; start >= 0 && ordered[start]!.responseTravelDegrees > endAngle - 360; start--) count++;
    if (count > 2) return false;
  }
  return true;
}

const byAnchor = (a: Approach, b: Approach) =>
  a.certificate.orderAnchorMs - b.certificate.orderAnchorMs || a.creationSequence - b.creationSequence;

export function createCertifiedSchedule(
  profile: EncounterProfile,
  options: { cadence?: boolean; initialTier?: number } = {},
) {
  let sequence = 0;
  let approaches: Approach[] = [];
  let anchors: PacingAnchor[] = [];
  let lastWarned: Approach | undefined;
  let cadence: CadenceScheduleState | null = profile.id === "standard" && options.cadence ? {
    tier: options.initialTier ?? 1,
    tierWindowStartTravelDegrees: 0,
    tierWindowEndTravelDegrees: 1800,
    lastCommittedResponseTravelDegrees: null,
    nextTargetTravelDegrees: getStandardCadenceTarget(options.initialTier ?? 1).targetSpacingDegrees,
    cadencePhaseDegrees: getStandardCadenceTarget(options.initialTier ?? 1).targetSpacingDegrees,
    committedPoints: [],
    cadenceFailure: false,
  } : null;

  function refreshCadence(clock: ScheduleClock): void {
    if (!cadence) return;
    const path = makeSpeedPath(profile, clock);
    const tier = Math.max(clock.tierFloor, tierAt(path, profile, clock.activeMs));
    if (tier !== cadence.tier) {
      cadence = {
        ...cadence,
        tier,
        tierWindowStartTravelDegrees: clock.ordinaryAngle,
        tierWindowEndTravelDegrees: clock.ordinaryAngle + 1800,
      };
    }
    updateCadenceTargets();
  }

  function updateCadenceTargets(): void {
    if (!cadence) return;
    const target = getStandardCadenceTarget(cadence.tier);
    const points = [...cadence.committedPoints].sort((a, b) => a.responseTravelDegrees - b.responseTravelDegrees);
    const tierPoints = points.filter(({ responseTravelDegrees }) =>
      responseTravelDegrees > cadence!.tierWindowStartTravelDegrees &&
      responseTravelDegrees <= cadence!.tierWindowEndTravelDegrees);
    const lastTierPoint = tierPoints.at(-1)?.responseTravelDegrees;
    const lastPoint = points.at(-1)?.responseTravelDegrees;
    let nextTarget: number;
    if (tierPoints.length < target.encountersPerFiveLaps) {
      const nextWindowSlot = cadence.tierWindowStartTravelDegrees + (tierPoints.length + 1) * target.targetSpacingDegrees;
      nextTarget = lastTierPoint === undefined
        ? nextWindowSlot
        : Math.min(nextWindowSlot, lastTierPoint + target.targetSpacingDegrees);
    } else {
      nextTarget = (lastPoint ?? cadence.tierWindowEndTravelDegrees) + target.targetSpacingDegrees;
    }
    cadence = {
      ...cadence,
      lastCommittedResponseTravelDegrees: lastPoint ?? null,
      nextTargetTravelDegrees: nextTarget,
      cadencePhaseDegrees: nextTarget - cadence.tierWindowStartTravelDegrees,
      committedPoints: points,
    };
  }

  function pointFor(approach: Approach, clock: ScheduleClock): EncounterResponsePoint {
    const { certificate } = approach;
    const responseTravelDegrees = ordinaryTravelAt(clock, certificate.speedPath, certificate.responseDemandMs);
    return {
      encounterId: approach.id,
      responseDemandMs: certificate.responseDemandMs,
      responseTravelDegrees,
      tier: certificate.tier,
      solidCount: certificate.solids.length,
    };
  }

  function makeApproach(patternId: string, centerMs: number, clock: ScheduleClock, id: number, revision: number): Approach | null {
    const pattern = profile.patterns.find(({ id }) => id === patternId);
    if (!pattern) return null;
    const speedPath = makeSpeedPath(profile, clock);
    const center = angleOnPath(speedPath, centerMs);
    const solids = pattern.solids.map(({ variant, rate }, i) => placeObstacle(`${id}:${i}`, variant, center, centerMs, rate));
    const certificate = certifyRoute({ profile, pattern, solids, centerMs, speedPath });
    if (!certificate) return null;
    return { id, creationSequence: id, approachRevision: revision, certificate, warned: false, opened: false, near: false,
      warningAtMs: revision ? clock.activeMs : certificate.warningDeadlineMs };
  }

  function pacingAt(approach: Approach, clock: ScheduleClock, path: readonly SpeedSegment[]): PacingAnchor {
    const activeAnchor = approach.certificate.orderAnchorMs;
    const ordinaryStart = Math.min(activeAnchor, Math.max(clock.activeMs, clock.excludedUntil));
    return { id: approach.id, solidCount: approach.certificate.solids.length,
      ordinaryMs: clock.ordinaryMs + activeAnchor - ordinaryStart,
      ordinaryAngle: clock.ordinaryAngle + angleOnPath(path, activeAnchor) - angleOnPath(path, ordinaryStart) };
  }

  function plan(queue: Approach[], now: number): Approach[] | null {
    queue.sort(byAnchor);
    if (!queue.every((item, index) => !index || canFollow(queue[index - 1].certificate, item.certificate))) return null;
    if (queue.some((item) => !item.warned && !item.approachRevision && lastWarned && byAnchor(item, lastWarned) < 0)) return null;
    const warnings = planWarningPublications(queue.flatMap((item, index) => item.warned ? [] : [{
      ...item, orderAnchorMs: item.certificate.orderAnchorMs,
      warningDeadlineMs: item.warningAtMs,
      warningEligibleMs: profile.id === "simplified" && index ? queue[index - 1].certificate.exitMs : now,
    }]), now);
    if (!warnings) return null;
    const publication = new Map(warnings.map(({ id, publishAtMs }) => [id, publishAtMs]));
    let planned = queue.map((item) => ({ ...item, warningAtMs: publication.get(item.id) ?? item.warningAtMs }));
    if (profile.id === "standard" && planned.length) {
      const first = planned[0];
      const responseSpeed = first.certificate.speedPath.findLast(({ startsAtMs }) =>
        startsAtMs <= first.certificate.responseDemandMs)?.degreesPerMs;
      const tier = responseSpeed === undefined ? 0 : profile.speedDegreesPerMs.indexOf(responseSpeed) + 1;
      if (tier < 1) return null;
      const count = getStandardTierPacing(tier).upcomingEncounterCount;
      if (planned.length >= count) {
        const firstResponse = first.certificate.responseDemandMs;
        const sequenceVisibleFrom = firstResponse - getStandardTierPacing(tier).minimumVisibleLeadMs -
          VISIBLE_LEAD_FRAME_GUARD_MS;
        const extended: Approach[] = [];
        for (const [index, item] of planned.entries()) {
          if (!index || index >= count) {
            extended.push(item);
            continue;
          }
          const trajectoryWindows = planned.slice(0, index).flatMap(({ certificate }) =>
            certificate.window ? [certificate.window] : []);
          const certificate = extendRouteVisibility(item.certificate, profile, sequenceVisibleFrom, trajectoryWindows);
          if (!certificate || certificate.exitMs <= sequenceVisibleFrom) return null;
          extended.push({ ...item, certificate });
        }
        planned = extended;
      }
    }
    const placed = planned.flatMap(({ certificate }) => certificate.solids);
    if (!hasSeparatedObstacles(placed, now, OBSTACLE_VISUAL_PADDING)) return null;
    if (profile.id === "standard" && planned.some((item) =>
      !approaches.some((old) => old.id === item.id && old.approachRevision === item.approachRevision) &&
      item.certificate.solids.some(({ visibleFromMs, responseDemandMs, minimumLeadMs }) =>
        Math.max(now, visibleFromMs) > responseDemandMs - minimumLeadMs))) return null;
    const solids = placed.map(({ visibleFromMs: from, visibleUntilMs: until }) => ({ from, until }));
    const path = planned.at(-1)?.certificate.speedPath ?? [];
    const boundaries = [...solids.map(({ from }) => from), ...path.map(({ startsAtMs }) => startsAtMs), now];
    if (boundaries.some((at) => {
      if (at < now) return false;
      const speed = path.findLast(({ startsAtMs }) => startsAtMs <= at)?.degreesPerMs;
      if (speed === undefined) return false;
      return solids.filter(({ from, until }) => from <= at && at < until).length >
        profile.visibleCaps[profile.speedDegreesPerMs.indexOf(speed)];
    })) return null;
    return planned;
  }

  function commitCandidates(candidates: Approach[], clock: ScheduleClock): Approach[] | null {
    refreshCadence(clock);
    const proposedPoints = cadence
      ? [...cadence.committedPoints.filter(({ encounterId }) => !candidates.some(({ id }) => id === encounterId)),
        ...candidates.map((candidate) => pointFor(candidate, clock))]
      : [];
    if (cadence && !validResponsePoints(proposedPoints)) return null;
    const reservations = candidates.map((candidate) =>
      pacingAt(candidate, clock, candidate.certificate.speedPath));
    const hasTierFiveCandidate = candidates.some(({ certificate }) =>
      certificate.speedPath.findLast(({ startsAtMs }) => startsAtMs <= certificate.orderAnchorMs)?.degreesPerMs ===
        profile.speedDegreesPerMs[4]);
    if (hasTierFiveCandidate && checkTierFivePacing(profile, anchors, reservations)) return null;
    const planned = plan([...approaches, ...candidates], clock.activeMs);
    if (!planned) return null;
    approaches = planned;
    anchors = [...anchors, ...reservations];
    sequence += candidates.length;
    if (cadence) {
      cadence = { ...cadence, committedPoints: proposedPoints };
      updateCadenceTargets();
    }
    return candidates.map((candidate) => approaches.find(({ id }) => id === candidate.id)!);
  }

  function admit(patternId: string, centerMs: number, clock: ScheduleClock, publishNoLaterThan?: number): Approach | null {
    refreshCadence(clock);
    const candidate = makeApproach(patternId, centerMs, clock, sequence + 1, 0);
    if (!candidate) return null;
    if (publishNoLaterThan !== undefined) {
      if (!Number.isFinite(publishNoLaterThan)) return null;
      candidate.warningAtMs = Math.min(candidate.warningAtMs, publishNoLaterThan);
    }
    return commitCandidates([candidate], clock)?.[0] ?? null;
  }

  function admitAtTravel(
    patternId: string,
    targetTravelDegrees: number,
    clock: ScheduleClock,
    publishNoLaterThan?: number,
  ): Approach | null {
    return attemptAtTravel(patternId, targetTravelDegrees, clock, publishNoLaterThan).approach;
  }

  function attemptAtTravel(
    patternId: string,
    targetTravelDegrees: number,
    clock: ScheduleClock,
    publishNoLaterThan?: number,
  ): { approach: Approach | null; latestAdmissibleAtMs: number | null } {
    refreshCadence(clock);
    if (!cadence || !Number.isFinite(targetTravelDegrees)) {
      return { approach: null, latestAdmissibleAtMs: null };
    }
    const pattern = profile.patterns.find(({ id }) => id === patternId);
    if (!pattern) return { approach: null, latestAdmissibleAtMs: null };
    const path = makeSpeedPath(profile, clock);
    const targetMs = timeAtOrdinaryTravel(clock, path, targetTravelDegrees);
    if (!Number.isFinite(targetMs)) return { approach: null, latestAdmissibleAtMs: null };
    const actionLead = pattern.solids.map(({ variant }) => OBSTACLE_CATALOG[variant].action?.startLeadMs[0] ?? 0)
      .find((lead) => lead > 0) ?? 250;
    let centerMs = targetMs + actionLead * profile.responseTimeScale;
    let candidate: Approach | null = null;
    for (let iteration = 0; iteration < 3; iteration++) {
      candidate = makeApproach(patternId, centerMs, clock, sequence + 1, 0);
      if (!candidate) return { approach: null, latestAdmissibleAtMs: null };
      const actualTravel = ordinaryTravelAt(clock, candidate.certificate.speedPath, candidate.certificate.responseDemandMs);
      const correction = targetMs - candidate.certificate.responseDemandMs;
      if (Math.abs(actualTravel - targetTravelDegrees) <= 0.05) break;
      centerMs += correction;
    }
    if (!candidate) return { approach: null, latestAdmissibleAtMs: null };
    if (publishNoLaterThan !== undefined) {
      if (!Number.isFinite(publishNoLaterThan)) {
        return { approach: null, latestAdmissibleAtMs: null };
      }
      candidate.warningAtMs = Math.min(candidate.warningAtMs, publishNoLaterThan);
    }
    const responsePoint = pointFor(candidate, clock);
    const angularBound = cadence.lastCommittedResponseTravelDegrees === null
      ? 360
      : cadence.lastCommittedResponseTravelDegrees + 360;
    if (responsePoint.responseTravelDegrees > angularBound ||
      !validResponsePoints([...cadence.committedPoints, responsePoint])) {
      return { approach: null, latestAdmissibleAtMs: null };
    }
    const approach = commitCandidates([candidate], clock)?.[0] ?? null;
    return {
      approach,
      latestAdmissibleAtMs: approach ? candidate.warningAtMs : Math.min(candidate.warningAtMs,
        candidate.certificate.responseDemandMs - candidate.certificate.minimumLeadMs),
    };
  }

  function admitSequence(
    placements: readonly { patternId: string; centerMs: number; publishNoLaterThan?: number }[],
    clock: ScheduleClock,
  ): Approach[] | null {
    refreshCadence(clock);
    if (!placements.length) return null;
    const candidates: Approach[] = [];
    for (const [index, placement] of placements.entries()) {
      if (placement.publishNoLaterThan !== undefined && !Number.isFinite(placement.publishNoLaterThan)) return null;
      const candidate = makeApproach(placement.patternId, placement.centerMs, clock, sequence + index + 1, 0);
      if (!candidate) return null;
      if (placement.publishNoLaterThan !== undefined) {
        candidate.warningAtMs = Math.min(candidate.warningAtMs, placement.publishNoLaterThan);
      }
      candidates.push(candidate);
    }
    return commitCandidates(candidates, clock);
  }

  function renew(id: number, clock: ScheduleClock): { excludedUntil: number } | null {
    refreshCadence(clock);
    const target = approaches[0];
    const window = target?.certificate.window;
    if (target?.id !== id || !target.warned || !window || clock.activeMs > window.closeMs) return null;
    const oldCenter = target.certificate.solids[0].referenceMs;
    const responseSpeed = target.certificate.speedPath.findLast(({ startsAtMs }) =>
      startsAtMs <= target.certificate.responseDemandMs)?.degreesPerMs;
    const tier = responseSpeed === undefined ? 0 : profile.speedDegreesPerMs.indexOf(responseSpeed) + 1;
    if (profile.id === "standard" && tier < 1) return null;
    const visibleLead = profile.id === "standard"
      ? getStandardTierPacing(tier).minimumVisibleLeadMs + VISIBLE_LEAD_FRAME_GUARD_MS
      : 0;
    const excludedUntil = clock.activeMs + Math.max(profile.warningLeadMs + 100, visibleLead);
    const proposal = { ...clock, excludedUntil };
    const candidate = makeApproach(target.certificate.patternId, excludedUntil + oldCenter - window.openMs, proposal, id, target.approachRevision + 1);
    if (!candidate || candidate.certificate.window?.openMs !== excludedUntil ||
      candidate.certificate.warningDeadlineMs < clock.activeMs) return null;
    const neighbors = approaches.slice(1);
    if (neighbors.some((other) => byAnchor(candidate, other) >= 0)) return null;
    const path = candidate.certificate.speedPath;
    // A changed speed forecast would change even an unmoved neighbor's certified trajectory.
    for (const { certificate } of neighbors) {
      const times = [clock.activeMs, certificate.exitMs, ...path.map(({ startsAtMs }) => startsAtMs),
        ...certificate.speedPath.map(({ startsAtMs }) => startsAtMs)];
      if (times.some((at) => at >= clock.activeMs && at <= certificate.exitMs &&
        Math.abs(angleOnPath(path, at) - angleOnPath(certificate.speedPath, at)) > 1e-8)) return null;
    }
    const planned = plan([candidate, ...neighbors], clock.activeMs);
    if (!planned) return null;
    const renewedPoints = cadence
      ? cadence.committedPoints.map((point) => point.encounterId === id ? pointFor(candidate, proposal) : point)
      : [];
    if (cadence && !validResponsePoints(renewedPoints)) return null;
    const reservations = planned.filter((item) => item.id === id || item.certificate.orderAnchorMs > clock.activeMs)
      .map((item) => pacingAt(item, proposal, path));
    const changed = reservations.filter((item) => {
      const old = anchors.find(({ id }) => id === item.id);
      return !old || Math.abs(old.ordinaryAngle - item.ordinaryAngle) > 1e-8 || Math.abs(old.ordinaryMs - item.ordinaryMs) > 1e-8;
    });
    if (planned.some(({ certificate }) => path.findLast(({ startsAtMs }) => startsAtMs <= certificate.orderAnchorMs)?.degreesPerMs === profile.speedDegreesPerMs[4]) &&
      checkTierFivePacing(profile, anchors, changed)) return null;
    approaches = planned;
    anchors = [...anchors.filter((old) => !reservations.some(({ id }) => id === old.id)), ...reservations];
    if (cadence) {
      cadence = { ...cadence, committedPoints: renewedPoints };
      updateCadenceTargets();
    }
    return { excludedUntil };
  }

  function cadenceDeadlineReached(clock: ScheduleClock, latestCandidateDeadlineMs: number | null): boolean {
    refreshCadence(clock);
    if (!cadence) return false;
    return latestCandidateDeadlineMs === null || clock.activeMs > latestCandidateDeadlineMs;
  }

  function nextSafeCadenceTravel(clock: ScheduleClock): number | null {
    refreshCadence(clock);
    if (!cadence) return null;
    const path = makeSpeedPath(profile, clock);
    const latestExitMs = Math.max(clock.activeMs, ...approaches.map(({ certificate }) => certificate.exitMs));
    const afterRouteClearance = ordinaryTravelAt(clock, path, latestExitMs) + 5;
    return Math.max(cadence.nextTargetTravelDegrees, afterRouteClearance);
  }

  function nextBoundary() {
    return Math.min(...approaches.flatMap((item) => [
      item.warned ? Infinity : item.warningAtMs,
      item.opened ? Infinity : item.certificate.window?.openMs ?? Infinity,
      item.near || item.certificate.window ? Infinity : item.certificate.angularPassageStartMs ?? Infinity,
    ]));
  }

  function publish(now: number, output: (cue: CertifiedCue) => boolean): boolean {
    if (now > nextBoundary()) return false;
    for (const item of approaches) {
      const deliver = (kind: CertifiedCue["kind"]) => output({
        kind, atMs: now, encounterId: item.id, approachRevision: item.approachRevision, certificate: item.certificate,
      });
      if (!item.warned && item.warningAtMs === now) {
        if (!deliver("warning")) return false;
        item.warned = true;
        if (item.approachRevision === 0) lastWarned = item;
      }
      if (!item.opened && item.certificate.window?.openMs === now) {
        if (!deliver("opening")) return false;
        item.opened = true;
      }
      if (!item.near && !item.certificate.window && item.certificate.angularPassageStartMs === now) {
        if (!deliver("near")) return false;
        item.near = true;
      }
    }
    return true;
  }

  return {
    admit, admitSequence, admitAtTravel, attemptAtTravel, renew, nextBoundary, publish,
    getCadenceState: () => cadence ? { ...cadence, committedPoints: cadence.committedPoints.map((point) => ({ ...point })) } : null,
    cadenceDeadlineReached,
    nextSafeCadenceTravel,
    failCadence() {
      if (cadence) cadence = { ...cadence, cadenceFailure: true };
    },
    refreshCadence,
    encounters: () => approaches.map((item) => ({ ...item })),
    pacing: () => anchors.map((item) => ({ ...item })),
    clearPassed(clock: ScheduleClock) {
      approaches = approaches.filter(({ certificate }) => certificate.exitMs > clock.activeMs);
      const previous = anchors.filter(({ ordinaryAngle }) => ordinaryAngle <= clock.ordinaryAngle).sort((a, b) => b.ordinaryAngle - a.ordinaryAngle)[0];
      anchors = anchors.filter((item) => item === previous || item.ordinaryAngle > clock.ordinaryAngle - 360 ||
        item.ordinaryMs > clock.ordinaryMs - profile.tier5MinEncounterGapMs || approaches.some(({ id }) => id === item.id));
    },
  };
}
import { OBSTACLE_VISUAL_PADDING } from "@/game/geometry/obstacle-footprint";
import { hasSeparatedObstacles } from "./obstacle-separation";
