import { getPattern, projectedTrackAngle } from "./encounters";
import type { BarrierPatternId, ObstacleEncounter } from "../types/endless";

export const WARNING_LEAD_MS = 2750;

interface PendingWarning {
  orderAnchorMs: number;
  creationSequence: number;
  warningDeadlineMs: number;
  warningEligibleMs: number;
}

export function planWarningPublications<T extends PendingWarning>(warnings: readonly T[], nowMs: number): (T & { publishAtMs: number })[] | null {
  const ordered = [...warnings].sort((a, b) => a.orderAnchorMs - b.orderAnchorMs || a.creationSequence - b.creationSequence);
  const scheduled: (T & { publishAtMs: number })[] = [];
  let nextPublication = Infinity;
  for (const warning of ordered.reverse()) {
    nextPublication = Math.min(nextPublication, warning.warningDeadlineMs);
    if (nextPublication < Math.max(nowMs, warning.warningEligibleMs)) return null;
    scheduled.push({ ...warning, publishAtMs: nextPublication });
  }
  return scheduled.reverse();
}

export function getRecommendedJumpWindow(pattern: BarrierPatternId) {
  const [opensAtLeadMs, closesAtLeadMs] = pattern === "low-barrier" ? [340, 140] : [610, 310];
  return { opensAtLeadMs, closesAtLeadMs, response: getPattern(pattern).requiredResponse };
}

export function getCueSchedule(encounter: ObstacleEncounter) {
  const warningAt = encounter.centerAtActiveMs - WARNING_LEAD_MS;
  if (encounter.patternId === "bird") {
    return { warningAt, markerAt: Infinity, startOpensAt: Infinity, startClosesAt: -Infinity, response: "stay-grounded" as const };
  }
  const window = getRecommendedJumpWindow(encounter.patternId);
  return {
    warningAt,
    markerAt: encounter.centerAtActiveMs - window.opensAtLeadMs,
    startOpensAt: encounter.centerAtActiveMs - window.opensAtLeadMs,
    startClosesAt: encounter.centerAtActiveMs - window.closesAtLeadMs,
    response: getPattern(encounter.patternId).requiredResponse,
  };
}

export function canAssistResume(encounter: ObstacleEncounter, activeElapsedMs: number, jumpStartedForEncounter: boolean): boolean {
  const schedule = getCueSchedule(encounter);
  return !jumpStartedForEncounter && activeElapsedMs >= schedule.startOpensAt && activeElapsedMs <= schedule.startClosesAt;
}

export function retimeForAssistedResume(encounter: ObstacleEncounter, activeElapsedMs: number, playerAngle: number, tier: number): { encounter: ObstacleEncounter; excludedMs: number } {
  if (encounter.patternId === "bird") throw new Error("Resume Assistance is only available for barriers.");
  const window = getRecommendedJumpWindow(encounter.patternId);
  const newCenter = activeElapsedMs + WARNING_LEAD_MS + window.opensAtLeadMs;
  return {
    encounter: { ...encounter, centerAtActiveMs: newCenter, trackAngle: projectedTrackAngle(playerAngle, activeElapsedMs, newCenter, tier), warningIssued: true, timingMarkerIssued: false },
    excludedMs: Math.max(0, newCenter - encounter.centerAtActiveMs),
  };
}
