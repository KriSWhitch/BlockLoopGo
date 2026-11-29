import type { Point } from "../types/simulation";

type RotatingPolygon = {
  pointsAt: (activeMs: number) => readonly Point[];
  degreesPerMs: number;
  maxRadius: number;
};

const TOLERANCE = 1e-9;
const MAX_INTERVALS = 256;
const radians = Math.PI / 180;

function pointSegmentDistance(p: Point, a: Point, b: Point) {
  const x = b.x - a.x, y = b.y - a.y;
  const lengthSquared = x * x + y * y;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / lengthSquared)) : 0;
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}

function inside(p: Point, polygon: readonly Point[]) {
  let contained = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) contained = !contained;
  }
  return contained;
}

const side = (a: Point, b: Point, p: Point) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

function polygonClearance(a: readonly Point[], b: readonly Point[]) {
  if (inside(a[0], b) || inside(b[0], a)) return 0;
  let clearance = Infinity;
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      const r = b[j], s = b[(j + 1) % b.length];
      if (side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0) return 0;
      clearance = Math.min(clearance, pointSegmentDistance(p, r, s), pointSegmentDistance(r, p, q));
    }
  }
  return clearance;
}

export function sweptSeparation(
  a: RotatingPolygon, b: RotatingPolygon, start: number, end: number, padding: number,
): "separated" | "conflict" | "unproven" {
  if (start >= end) return "separated";
  const rate = Math.abs(a.degreesPerMs - b.degreesPerMs) * radians * Math.min(a.maxRadius, b.maxRadius);
  const pending: [number, number][] = [[start, end]];
  let remaining = MAX_INTERVALS;
  while (pending.length && remaining-- > 0) {
    const [lo, hi] = pending.pop()!;
    const mid = lo + (hi - lo) / 2;
    const clearance = polygonClearance(a.pointsAt(mid), b.pointsAt(mid));
    if (clearance <= padding + TOLERANCE) return "conflict";
    // In the co-rotating frame, only relative angular motion can shrink the gap.
    if (clearance > padding + TOLERANCE + rate * (hi - lo) / 2) continue;
    if (mid === lo || mid === hi) return "unproven";
    pending.push([mid, hi], [lo, mid]);
  }
  return pending.length ? "unproven" : "separated";
}
