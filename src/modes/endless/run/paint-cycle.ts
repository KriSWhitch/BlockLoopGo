import { strictlyBeforeContact } from "@/game/collision/continuous-contact";
import type { ContactBracket, MotionSpan } from "@/game/types/simulation";

type CoveredArc = readonly [startAngle: number, endAngle: number];
const TURN = 360;

export function createPaintCycle() {
  let intervals: CoveredArc[] = [];
  let coveredLength = 0;
  let cycle = 0;

  function add(start: number, end: number) {
    const merged: CoveredArc[] = [];
    for (const arc of intervals) {
      if (arc[1] < start) merged.push(arc);
      else if (arc[0] > end) {
        merged.push([start, end]);
        start = arc[0];
        end = arc[1];
      } else {
        start = Math.min(start, arc[0]);
        end = Math.max(end, arc[1]);
      }
    }
    merged.push([start, end]);
    intervals = merged;
    coveredLength = merged.reduce((sum, arc) => sum + arc[1] - arc[0], 0);
  }

  function closingAngle(start: number, end: number) {
    let previousEnd = 0;
    let lastGapEnd: number | null = null;
    for (const arc of [...intervals, [TURN, TURN] as const]) {
      if (previousEnd < arc[0]) {
        if (previousEnd < start || arc[0] > end) return null;
        lastGapEnd = arc[0];
      }
      previousEnd = arc[1];
    }
    return lastGapEnd;
  }

  return {
    intervals: () => intervals as readonly CoveredArc[],
    progress: () => coveredLength / TURN,
    advance(span: MotionSpan, contact?: Pick<ContactBracket, "lowerMs" | "upperMs">) {
      const completions: { cycle: number; atMs: number; tier: number }[] = [];
      if (span.phase !== "grounded" || !span.scoringEligible) return completions;
      const safeFraction = contact ? Math.min(1, Math.max(0, (contact.lowerMs - span.startMs) / (span.endMs - span.startMs))) : 1;
      const safeEnd = span.startAngle + (span.endAngle - span.startAngle) * safeFraction;
      let cursor = span.startAngle;
      while (cursor < safeEnd) {
        const base = Math.floor(cursor / TURN) * TURN;
        const end = Math.min(base + TURN, safeEnd);
        const closing = closingAngle(cursor - base, end - base);
        if (closing === null) {
          add(cursor - base, end - base);
          cursor = end;
        } else {
          const angle = base + closing;
          const fraction = (angle - span.startAngle) / (span.endAngle - span.startAngle);
          const atMs = span.startMs + (span.endMs - span.startMs) * fraction;
          if (contact && !strictlyBeforeContact(atMs, contact.lowerMs)) {
            add(cursor - base, closing);
            break;
          }
          completions.push({ cycle: ++cycle, atMs, tier: span.tier });
          intervals = [];
          coveredLength = 0;
          cursor = angle;
        }
      }
      return completions;
    },
  };
}
