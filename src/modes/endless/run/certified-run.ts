import { combineConfirmedContacts, findMovingContact } from "@/game/collision/continuous-contact";
import { jumpPose, MAX_ASCENT_MS, MIN_ASCENT_MS, nextMotionSpan, sampleMotion } from "@/game/motion/motion-spans";
import type { JumpTrajectory, MotionSpan } from "@/game/types/simulation";
import {
  angleOnPath, createCertifiedSchedule, makeSpeedPath, type CertifiedCue, type ScheduleClock,
} from "../rules/certified-schedule";
import { evaluatePlacedObstacle } from "../rules/obstacle-catalog";
import { VISIBLE_LEAD_FRAME_GUARD_MS } from "../rules/route-certificates";
import { getStandardCadenceTarget, getStandardTierPacing, STANDARD_PROFILE, type EncounterProfile } from "../rules/profiles";
import type { RunState } from "../types/endless";
import { createPaintCycle } from "./paint-cycle";

type PaintBonus = { cycle: number; atMs: number; tier: number; points: number };
type PublishedCue = CertifiedCue & { publishedAtMs: number };

interface CertifiedRunOptions {
  profile?: EncounterProfile;
  initialTier?: number;
  initialApproaches?: readonly { patternId: string; centerMs: number; publishNoLaterThan?: number }[];
  randomSource?: () => number;
  waitForVisibleFrame?: boolean;
}

export interface CertifiedEncounterOpening {
  encounters: readonly { patternId: string; centerMs: number }[];
  relativePositionsDegrees: readonly number[];
  relativeAngularGaps: readonly number[];
  signature: string;
  randomSource: () => number;
  attemptState: number;
}

export interface VisibleLeadEvidence {
  solidId: string;
  scheduledVisibleFromMs: number;
  firstVisibleFrameMs: number;
  predictedResponseDemandMs: number;
  responseDemandMs: number;
  visibleLeadMs: number;
  lateRenderDeferralMs: number;
  tier: number;
  minimumLeadMs: number;
}

function timeAtPathAngle(path: ReturnType<typeof makeSpeedPath>, targetAngle: number): number {
  for (let index = 0; index < path.length; index++) {
    const segment = path[index];
    const next = path[index + 1];
    const endAngle = next ? angleOnPath(path, next.startsAtMs) : Infinity;
    if (targetAngle >= segment.angle && targetAngle <= endAngle) {
      return segment.startsAtMs + (targetAngle - segment.angle) / segment.degreesPerMs;
    }
  }
  return Infinity;
}

export function createCertifiedRun({
  profile = STANDARD_PROFILE,
  initialTier = 1,
  initialApproaches,
  randomSource = Math.random,
  waitForVisibleFrame = false,
}: CertifiedRunOptions = {}) {
  const initialClock = (): ScheduleClock => ({
    activeMs: 0, ordinaryMs: 0, angle: 0, ordinaryAngle: 0, excludedUntil: 0,
    tierFloor: Math.max(1, Math.min(profile.speedDegreesPerMs.length, Math.trunc(initialTier))),
  });
  let state: RunState = "ready";
  let schedule = createCertifiedSchedule(profile, {
    cadence: profile.id === "standard" && !initialApproaches,
    initialTier,
  });
  let clock = initialClock();
  let path = makeSpeedPath(profile, clock);
  let paint = createPaintCycle();
  let bonusPoints = 0;
  let jump: JumpTrajectory | null = null;
  let held = false;
  let assistedTarget: number | null = null;
  let acted = new Set<number>();
  let nextAdmissionMs = 0;
  let selection = 0;
  let pendingCadenceTarget: { previous: number | null; preferred: number } | null = null;
  let opening: CertifiedEncounterOpening | null = null;
  let visibilityEvidence = new Map<string, VisibleLeadEvidence>();
  let attemptState = 0;
  let cueOutput: ((cue: PublishedCue) => boolean) | undefined;
  const paintListeners = new Set<(event: PaintBonus) => void>();
  const motionListeners = new Set<(span: MotionSpan) => void>();

  const angleAt = (ms: number) => angleOnPath(path, ms);
  const tierAt = (ms: number) => profile.speedDegreesPerMs.indexOf(path.findLast(({ startsAtMs }) => startsAtMs <= ms)!.degreesPerMs) + 1;
  function admitNext() {
    const queued = schedule.encounters();
    const lookahead = profile.id === "standard" ? getStandardTierPacing(tierAt(clock.activeMs)).upcomingEncounterCount : 2;
    if (clock.activeMs < nextAdmissionMs || queued.length > lookahead || clock.activeMs < clock.excludedUntil) return;
    const eligible = profile.patterns.filter(({ firstTier }) => firstTier <= tierAt(clock.activeMs));
    if (profile.id === "standard") {
      schedule.refreshCadence(clock);
      const cadence = schedule.getCadenceState();
      if (!cadence) return;
      const lowerBound = schedule.nextSafeCadenceTravel(clock);
      if (lowerBound === null) return;
      const previous = cadence.lastCommittedResponseTravelDegrees;
      if (!pendingCadenceTarget || pendingCadenceTarget.previous !== previous) {
        pendingCadenceTarget = { previous, preferred: lowerBound };
      }
      const preferred = pendingCadenceTarget.preferred;
      const upperBound = (previous ?? 0) + 360;
      const candidates = [...eligible];
      for (let index = candidates.length - 1; index > 0; index--) {
        const value = randomSource();
        if (!Number.isFinite(value) || value < 0 || value >= 1) {
          throw new RangeError(`Admission random sample must be in [0, 1), got ${value}`);
        }
        const swap = Math.floor(value * (index + 1));
        [candidates[index], candidates[swap]] = [candidates[swap]!, candidates[index]!];
      }
      let latestCandidateDeadlineMs: number | null = null;
      for (let travel = preferred; travel <= upperBound && (previous === null || travel < upperBound); travel += 5) {
        if (travel < lowerBound) continue;
        for (const pattern of candidates) {
          const attempt = schedule.attemptAtTravel(pattern.id, travel, clock);
          if (attempt.latestAdmissibleAtMs !== null) {
            latestCandidateDeadlineMs = Math.max(latestCandidateDeadlineMs ?? -Infinity, attempt.latestAdmissibleAtMs);
          }
          if (attempt.approach) {
            pendingCadenceTarget = null;
            selection++;
            nextAdmissionMs = clock.activeMs + 127;
            return;
          }
        }
      }
      if (schedule.cadenceDeadlineReached(clock, latestCandidateDeadlineMs)) {
        schedule.failCadence();
        state = "ended";
      } else {
        nextAdmissionMs = clock.activeMs + 127;
      }
      return;
    }

    const pattern = eligible[selection % eligible.length];
    const last = queued.at(-1);
    const scale = profile.responseTimeScale;
    const earliest = Math.max(clock.activeMs + (selection === 0 ? 6000 : 1100 * scale),
      (last?.certificate.solids[0].referenceMs ?? -Infinity) + 1450 * scale);
    // Alternate phases around the ring so recurring jumps do not leave a permanent unpainted arc.
    const center = earliest + (selection % 3) * 137 * scale;
    if (schedule.admit(pattern.id, center, clock)) selection++;
    nextAdmissionMs = clock.activeMs + 127;
  }

  function chooseOpening(): CertifiedEncounterOpening | null {
    if (profile.id !== "standard") return null;
    const sample = () => {
      const value = randomSource();
      if (!Number.isFinite(value) || value < 0 || value >= 1) {
        throw new RangeError(`Opening random sample must be in [0, 1), got ${value}`);
      }
      return value;
    };
    const speedPath = makeSpeedPath(profile, clock);
    const target = getStandardCadenceTarget(tierAt(0));
    const minimumPhase = Math.max(120, Math.ceil(
      (getStandardTierPacing(target.tier).minimumVisibleLeadMs + VISIBLE_LEAD_FRAME_GUARD_MS) *
      speedPath[0]!.degreesPerMs / 5,
    ) * 5);
    if (minimumPhase >= target.targetSpacingDegrees) return null;
    for (let attempt = 0; attempt < 128; attempt++) {
      const phaseSteps = Math.floor((target.targetSpacingDegrees - minimumPhase) / 5) + 1;
      const phaseSample = (sample() + sample() + sample()) / 3;
      const phase = minimumPhase + Math.floor(phaseSample * phaseSteps) * 5;
      const scratch = createCertifiedSchedule(profile, { cadence: true, initialTier: target.tier });
      const patternIds: string[] = [];
      const targetTravels = [phase];
      for (let index = 1; index < 3; index++) {
        const minimumGap = Math.min(180, target.targetSpacingDegrees);
        const gapSteps = Math.floor((target.targetSpacingDegrees - minimumGap) / 5) + 1;
        const gap = minimumGap + Math.floor(sample() * gapSteps) * 5;
        targetTravels.push(targetTravels[index - 1]! + gap);
      }
      let accepted = true;
      for (let index = 0; index < 3; index++) {
        const targetTravel = targetTravels[index]!;
        const targetMs = timeAtPathAngle(speedPath, targetTravel);
        const encounterTier = tierAt(targetMs);
        const eligible = profile.patterns.filter(({ firstTier }) => firstTier <= encounterTier);
        if (!eligible.length) {
          accepted = false;
          break;
        }
        const pattern = eligible[Math.floor(sample() * eligible.length)]!;
        if (!scratch.admitAtTravel(pattern.id, targetTravel, clock)) {
          accepted = false;
          break;
        }
        patternIds.push(pattern.id);
      }
      if (!accepted) continue;
      const cadencePoints = scratch.getCadenceState()!.committedPoints;
      const placements = scratch.encounters().map(({ certificate }) => ({
        patternId: certificate.patternId,
        centerMs: certificate.solids[0]!.referenceMs,
      }));
      const actualPositions = cadencePoints.map(({ responseTravelDegrees }) => {
        const position = ((responseTravelDegrees % 360) + 360) % 360;
        const rounded = Math.round(position / 5) * 5;
        return rounded === 360 ? 0 : rounded;
      });
      const gaps = cadencePoints.slice(1).map((point, index) =>
        point.responseTravelDegrees - cadencePoints[index]!.responseTravelDegrees);
      const signature = `${patternIds.join(">")}|${actualPositions.join(",")}`;
      return {
        encounters: placements,
        relativePositionsDegrees: actualPositions,
        relativeAngularGaps: gaps,
        signature,
        randomSource,
        attemptState,
      };
    }
    return null;
  }

  function start() {
    if (state !== "ready" && state !== "ended") return;
    clock = initialClock();
    path = makeSpeedPath(profile, clock);
    schedule = createCertifiedSchedule(profile, {
      cadence: profile.id === "standard" && !initialApproaches,
      initialTier: clock.tierFloor,
    });
    paint = createPaintCycle();
    bonusPoints = 0;
    jump = null;
    held = false;
    assistedTarget = null;
    acted = new Set();
    nextAdmissionMs = 0;
    selection = 0;
    pendingCadenceTarget = null;
    visibilityEvidence = new Map();
    attemptState++;
    if (initialApproaches) {
      opening = null;
      for (const { patternId, centerMs, publishNoLaterThan } of initialApproaches) {
        if (!schedule.admit(patternId, centerMs, clock, publishNoLaterThan)) {
          throw new RangeError(`Uncertified initial encounter: ${patternId} at ${centerMs} ms`);
        }
      }
    } else if (profile.id === "standard") {
      opening = chooseOpening();
      if (!opening) {
        schedule.failCadence();
        state = "ended";
        return;
      }
      if (!schedule.admitSequence(opening.encounters, clock)) {
        throw new RangeError("Selected Standard opening was not admitted atomically");
      }
      selection = opening.encounters.length;
    } else {
      opening = null;
      admitNext();
    }
    if (state !== "ended") state = "active";
  }

  function inputDown() {
    if (state !== "active" || held || jump) return;
    held = true;
    jump = { startedAt: clock.activeMs, ascentMs: MAX_ASCENT_MS * profile.responseTimeScale, motion: profile.motion };
    const target = schedule.encounters()[0];
    if (target?.warned) acted.add(target.id);
  }

  function inputUp() {
    if (!held) return;
    held = false;
    if (jump && jumpPose(clock.activeMs, jump).phase === "ascending") {
      jump.ascentMs = Math.max(MIN_ASCENT_MS * profile.responseTimeScale, clock.activeMs - jump.startedAt);
    }
  }

  function pause() {
    if (state !== "active") return;
    const target = schedule.encounters()[0];
    assistedTarget = !jump && !held && target?.warned && !acted.has(target.id) &&
      target.certificate.window && clock.activeMs <= target.certificate.window.closeMs ? target.id : null;
    inputUp();
    state = "paused";
  }

  function resume(assist = false) {
    if (state !== "paused") return false;
    const renewedSolids = schedule.encounters()[0]?.certificate.solids;
    const renewal = assist && assistedTarget !== null ? schedule.renew(assistedTarget, clock) : null;
    assistedTarget = null;
    if (renewal) {
      for (const { id } of renewedSolids ?? []) visibilityEvidence.delete(id);
      clock = { ...clock, ...renewal };
      path = makeSpeedPath(profile, clock);
    }
    state = "active";
    if (renewal) publish();
    return Boolean(renewal);
  }

  function publish() {
    return schedule.publish(clock.activeMs, (cue) => cueOutput?.({ ...cue, publishedAtMs: clock.activeMs }) === true);
  }

  const scheduledSolids = () => schedule.encounters().flatMap(({ certificate }) => certificate.solids);

  function reportVisibleFrame(solidIds: readonly string[], activeMs: number) {
    if (!Number.isFinite(activeMs)) throw new RangeError(`Visible frame timestamp must be finite: ${activeMs}`);
    if (waitForVisibleFrame && activeMs !== clock.activeMs) {
      throw new RangeError(`Visible frame timestamp ${activeMs} does not match the active clock ${clock.activeMs}`);
    }
    if (!solidIds.length) return;
    const solids = new Map(scheduledSolids().map((solid) => [solid.id, solid]));
    const drawn = solidIds.map((id) => {
      const solid = solids.get(id);
      if (!solid || activeMs < solid.visibleFromMs || activeMs >= solid.visibleUntilMs) {
        throw new RangeError(`Solid ${id} is not visible at ${activeMs}`);
      }
      return solid;
    });
    for (const solid of drawn) {
      const solidId = solid.id;
      if (visibilityEvidence.has(solidId)) continue;
      const lateRenderDeferralMs = Math.max(0, activeMs - solid.scheduledVisibleFromMs);
      const visibleLeadMs = solid.predictedResponseDemandMs - activeMs;
      visibilityEvidence.set(solidId, {
        solidId,
        scheduledVisibleFromMs: solid.scheduledVisibleFromMs,
        firstVisibleFrameMs: activeMs,
        predictedResponseDemandMs: solid.predictedResponseDemandMs,
        responseDemandMs: solid.predictedResponseDemandMs,
        visibleLeadMs,
        lateRenderDeferralMs,
        tier: solid.tier,
        minimumLeadMs: solid.minimumLeadMs,
      });
    }
  }

  function advance(deltaMs: number) {
    if (state !== "active" || !Number.isFinite(deltaMs) || deltaMs < 0) return;
    if (schedule.nextBoundary() <= clock.activeMs) {
      publish();
      return;
    }
    const target = clock.activeMs + deltaMs;
    while (state === "active" && clock.activeMs < target) {
      if (!initialApproaches) admitNext();
      if (state !== "active") return;
      const boundary = schedule.nextBoundary();
      if (boundary <= clock.activeMs) {
        publish();
        return;
      }
      const solids = scheduledSolids();
      // Do not spend reaction time before the renderer has drawn the obstacle.
      const visibilityDeadline = waitForVisibleFrame && profile.id === "standard"
        ? Math.min(...solids.filter(({ id }) => !visibilityEvidence.has(id))
          .map(({ responseDemandMs, minimumLeadMs }) => responseDemandMs - minimumLeadMs))
        : Infinity;
      if (clock.activeMs >= visibilityDeadline) return;
      const geometryBoundary = Math.min(...solids.flatMap(({ visibleFromMs, visibleUntilMs }) =>
        [visibleFromMs, visibleUntilMs].filter((at) => at > clock.activeMs)));
      const tierBoundary = path.find(({ startsAtMs }) => startsAtMs > clock.activeMs)?.startsAtMs ?? Infinity;
      const exit = Math.min(...schedule.encounters().map(({ certificate }) => certificate.exitMs));
      const admission = nextAdmissionMs > clock.activeMs ? nextAdmissionMs : Infinity;
      const limit = Math.min(target, clock.activeMs + 10, boundary, tierBoundary, geometryBoundary, exit, admission, visibilityDeadline);
      let span = nextMotionSpan(clock.activeMs, limit, jump, angleAt, tierAt(clock.activeMs), clock.excludedUntil);
      const contact = combineConfirmedContacts(solids.flatMap((solid) => {
        if (solid.visibleFromMs > span.startMs || solid.visibleUntilMs <= span.startMs) return [];
        const hit = findMovingContact(span, evaluatePlacedObstacle(solid, span.startMs).points, solid.degreesPerMs);
        return hit ? [hit] : [];
      }));
      if (contact && contact.confirmedAtMs > span.startMs) {
        const end = sampleMotion(span, contact.confirmedAtMs);
        span = { ...span, endMs: contact.confirmedAtMs, endAngle: end.angle, endOffset: end.offset };
      } else if (contact) {
        state = "ended";
        return;
      }
      clock.angle = span.endAngle;
      clock.activeMs = span.endMs;
      if (span.scoringEligible) {
        clock.ordinaryMs += span.endMs - span.startMs;
        clock.ordinaryAngle += span.endAngle - span.startAngle;
      }
      if (profile.id === "standard" && tierAt(clock.activeMs) !== tierAt(span.startMs)) {
        schedule.refreshCadence(clock);
      }
      for (const event of paint.advance(span, contact ?? undefined)) {
        const points = event.tier * 10;
        bonusPoints += points;
        paintListeners.forEach((listener) => listener({ ...event, points }));
      }
      motionListeners.forEach((listener) => listener(span));
      if (jump && jumpPose(clock.activeMs, jump).phase === "grounded") {
        jump = null;
        held = false;
      }
      if (contact) {
        state = "ended";
        return;
      }
      schedule.clearPassed(clock);
      if (clock.activeMs === boundary) {
        publish();
        return;
      }
    }
  }

  return {
    start, advance, inputDown, inputUp, pause, resume,
    getSnapshot: () => ({ ...clock, state, tier: tierAt(clock.activeMs),
      cadenceFailure: schedule.getCadenceState()?.cadenceFailure ?? false,
      offset: jumpPose(clock.activeMs, jump).offset, phase: jumpPose(clock.activeMs, jump).phase,
      survivalPoints: Math.floor(clock.ordinaryMs / 100), bonusPoints, trackCoverage: paint.progress() }),
    getPaintIntervals: paintIntervals,
    getEncounters: () => schedule.encounters(),
    getOpening: () => opening,
    reportVisibleFrame,
    getVisibilityEvidence: () => [...visibilityEvidence.values()].map((item) => ({ ...item })),
    getPacingHistory: () => schedule.pacing(),
    getCadenceState: () => schedule.getCadenceState(),
    getVisibleSolids: () => scheduledSolids()
      .filter(({ visibleFromMs, visibleUntilMs }) => visibleFromMs <= clock.activeMs && clock.activeMs < visibleUntilMs),
    setCueOutput(output: ((cue: PublishedCue) => boolean) | undefined) { cueOutput = output; },
    subscribePaint(listener: (event: PaintBonus) => void) { paintListeners.add(listener); return () => paintListeners.delete(listener); },
    subscribeMotion(listener: (span: MotionSpan) => void) { motionListeners.add(listener); return () => motionListeners.delete(listener); },
  };

  function paintIntervals() { return paint.intervals(); }
}
