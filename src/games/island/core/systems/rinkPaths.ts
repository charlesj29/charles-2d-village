// Lines for skating along (map px): evenly spaced points, so a skater can be put any distance along
// one; ovals to go round, and gentle curves to join them. Pure.

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Evenly spaced points (`spacing` apart); a closed line's last point joins back up with its first. */
export interface Line {
  readonly points: readonly Point[];
  readonly spacing: number;
  readonly length: number;
}

/** Points this far apart, or as near as divides the line (close: round a bend, no kinks). */
export const LINE_SPACING_PX = 1;
const FINE_SAMPLES = 512;

/** A line through these points, resampled evenly (`closed`: the last point meets the first). */
export function evenLine(through: readonly Point[], closed: boolean): Line {
  const lengths = [0];
  for (let i = 1; i < through.length; i++) {
    const a = through[i - 1] ?? { x: 0, y: 0 };
    const b = through[i] ?? a;
    lengths.push((lengths[i - 1] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = lengths.at(-1) ?? 0;
  const count = Math.max(1, Math.round(length / LINE_SPACING_PX));
  const spacing = length / count;
  const points: Point[] = [];
  let j = 1;
  for (let n = 0; n < (closed ? count : count + 1); n++) {
    const d = n * spacing;
    while (j < through.length - 1 && (lengths[j] ?? 0) < d) j++;
    const a = through[j - 1] ?? { x: 0, y: 0 };
    const b = through[j] ?? a;
    const span = (lengths[j] ?? 0) - (lengths[j - 1] ?? 0);
    const t = span > 0 ? (d - (lengths[j - 1] ?? 0)) / span : 0;
    points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return { points, spacing, length };
}

/** Round an oval (centre, radii). */
export function ovalLine(cx: number, cy: number, rx: number, ry: number): Line {
  const fine: Point[] = [];
  for (let s = 0; s <= FINE_SAMPLES; s++) {
    const a = (s / FINE_SAMPLES) * Math.PI * 2;
    fine.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return evenLine(fine, true);
}

/** A smooth curve from `from` to `to`, leaving the one along `c1` and arriving at the other from `c2`. */
export function curveLine(from: Point, c1: Point, c2: Point, to: Point): Line {
  const fine: Point[] = [];
  for (let s = 0; s <= FINE_SAMPLES / 4; s++) {
    const t = s / (FINE_SAMPLES / 4);
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    fine.push({
      x: a * from.x + b * c1.x + c * c2.x + d * to.x,
      y: a * from.y + b * c1.y + c * c2.y + d * to.y,
    });
  }
  return evenLine(fine, false);
}

/** A point along a line (`closed`: round and round; else it stops at the ends). */
export function pointOn(line: Line, distance: number, closed: boolean): Point {
  const { points, spacing } = line;
  const count = points.length;
  if (count === 0 || spacing <= 0) return points[0] ?? { x: 0, y: 0 };
  const total = closed ? count * spacing : (count - 1) * spacing;
  const d = closed ? ((distance % total) + total) % total : Math.max(0, Math.min(total, distance));
  const at = d / spacing;
  const n = Math.floor(at);
  const a = points[n % count] ?? points[0] ?? { x: 0, y: 0 };
  const b = points[closed ? (n + 1) % count : Math.min(count - 1, n + 1)] ?? a;
  const t = at - n;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Which way a closed line runs at a distance along it (a unit vector). */
export function headingOn(line: Line, distance: number): Point {
  const a = pointOn(line, distance - line.spacing, true);
  const b = pointOn(line, distance + line.spacing, true);
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}
