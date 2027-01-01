// How far every spot is from an outline. The outline runs where a field of numbers crosses 0, found
// between the samples (marching squares), so it is smooth however coarse the grid. Pure.

/** Distances are exact up to this many samples away from the outline, and no more than that beyond. */
const REACH = 4;

type Point = readonly [x: number, y: number];

function distanceToLine(px: number, py: number, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** The bits of outline crossing the square between four samples, in samples. */
function crossings(field: Float32Array, width: number, x: number, y: number): Point[][] {
  const at = (dx: number, dy: number): number => field[(y + dy) * width + x + dx] ?? 0;
  const [nw, ne, sw, se] = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
  const between = (a: number, b: number): number | null => (a > 0 === b > 0 ? null : a / (a - b));
  const [top, right, bottom, left] = [
    between(nw, ne),
    between(ne, se),
    between(sw, se),
    between(nw, sw),
  ];
  const points: Point[] = [];
  if (top !== null) points.push([x + top, y]);
  if (right !== null) points.push([x + 1, y + right]);
  if (bottom !== null) points.push([x + bottom, y + 1]);
  if (left !== null) points.push([x, y + left]);
  const [a, b, c, d] = points;
  if (!a || !b) return [];
  if (!c || !d) return [[a, b]];
  // (A saddle: the ground joins through the middle if the middle is part of it.)
  const joined = nw + ne + sw + se > 0 === nw > 0;
  return joined
    ? [
        [a, b],
        [c, d],
      ]
    : [
        [a, d],
        [b, c],
      ];
}

/** The signed distance to the field's outline at every sample, in units of `sampleSize`. */
export function spreadContour(
  field: Float32Array,
  width: number,
  height: number,
  sampleSize: number,
): Float32Array {
  const distance = new Float32Array(field.length).fill(REACH);
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      for (const [a, b] of crossings(field, width, x, y)) {
        if (!a || !b) continue;
        for (let sy = Math.max(0, y - REACH); sy <= Math.min(height - 1, y + 1 + REACH); sy++) {
          for (let sx = Math.max(0, x - REACH); sx <= Math.min(width - 1, x + 1 + REACH); sx++) {
            const i = sy * width + sx;
            distance[i] = Math.min(distance[i] ?? REACH, distanceToLine(sx, sy, a, b));
          }
        }
      }
    }
  }
  return distance.map((d, i) => d * sampleSize * ((field[i] ?? 0) > 0 ? 1 : -1));
}
