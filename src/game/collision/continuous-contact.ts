import { sampleMotion } from "../motion/motion-spans";
import { BALL_RADIUS, ballCenter } from "../geometry/playfield-geometry";
import type { ContactBracket, MotionSpan, Point } from "../types/simulation";

export const CONTACT_EPSILON = 1e-6;
const TIME_BRACKET_MS = 0.01;
const NUMERIC_MARGIN = 1e-10;

export function combineConfirmedContacts(contacts: readonly ContactBracket[]): ContactBracket | null {
  if (contacts.length === 0) return null;
  return contacts.reduce((first, contact) => ({
    lowerMs: Math.min(first.lowerMs, contact.lowerMs),
    upperMs: Math.min(first.upperMs, contact.upperMs),
    confirmedAtMs: Math.min(first.confirmedAtMs, contact.confirmedAtMs),
  }));
}

export function strictlyBeforeContact(atMs: number, lowerMs: number): boolean {
  // Angular-to-time interpolation can round to either side of an exact tie.
  const roundingMs = 8 * Number.EPSILON * Math.max(1, Math.abs(atMs), Math.abs(lowerMs));
  return lowerMs - atMs > roundingMs;
}

export function penetrationAt(angle: number, offset: number, polygon: readonly Point[]): number {
  const center = ballCenter(angle, offset);
  let distanceSquared = Infinity;
  let inside = false;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const x = center.x - a.x, y = center.y - a.y;
    if ((a.y > center.y) !== (b.y > center.y) && center.x < a.x + dx * y / dy) inside = !inside;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, (x * dx + y * dy) / lengthSquared));
    distanceSquared = Math.min(distanceSquared, (x - t * dx) ** 2 + (y - t * dy) ** 2);
  }
  return BALL_RADIUS - (inside ? 0 : Math.sqrt(distanceSquared));
}

export function findContact(span: MotionSpan, polygon: readonly Point[], clearanceMargin = 0): ContactBracket | null {
  return findMovingContact(span, polygon, 0, clearanceMargin);
}

export function findMovingContact(span: MotionSpan, polygonAtStart: readonly Point[], solidDegreesPerMs: number, clearanceMargin = 0): ContactBracket | null {
  const duration = span.endMs - span.startMs;
  if (!(duration > 0)) return null;
  const relativeTravel = span.endAngle - span.startAngle - solidDegreesPerMs * duration;
  const maxRadius = 1 - Math.min(span.startOffset, span.endOffset);
  const speedBound = (Math.abs(relativeTravel) * Math.PI / 180 * maxRadius +
    Math.abs(span.endOffset - span.startOffset)) / duration;
  function penetration(at: number) {
    const { angle, offset } = sampleMotion(span, at);
    return penetrationAt(angle - solidDegreesPerMs * (at - span.startMs), offset, polygonAtStart) + clearanceMargin;
  }

  function search(lo: number, hi: number, left: number, right: number): ContactBracket | null {
    const mid = lo + (hi - lo) / 2;
    const center = penetration(mid);
    const reach = speedBound * (hi - lo) / 4 + NUMERIC_MARGIN;
    const sampledMax = Math.max(left, center, right);
    if (sampledMax + reach <= CONTACT_EPSILON) return null;
    const confirmed = sampledMax - NUMERIC_MARGIN > CONTACT_EPSILON;
    if (confirmed && hi - lo <= TIME_BRACKET_MS) {
      return {
        lowerMs: lo, upperMs: hi,
        confirmedAtMs: left - NUMERIC_MARGIN > CONTACT_EPSILON ? lo : center - NUMERIC_MARGIN > CONTACT_EPSILON ? mid : hi,
      };
    }
    if ((!confirmed && reach + NUMERIC_MARGIN <= CONTACT_EPSILON / 4) || mid === lo || mid === hi) return null;
    return search(lo, mid, left, center) ?? search(mid, hi, center, right);
  }
  return search(span.startMs, span.endMs, penetration(span.startMs), penetration(span.endMs));
}
