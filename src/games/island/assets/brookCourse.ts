// Where the brook's water runs: one winding line from its spring down to the lake through the tiles
// `carveStream` gave it (corners rounded, wandering a little from side to side, swelling and narrowing), and
// for every pixel near it how far along and how far across the stream it is. Pure.
import { hashCoords } from '@/shared/engine/random';
import type { World, WorldObject } from '../core/world/world';

const T = 16;
const HASH_RANGE = 2 ** 32;

export interface CoursePoint {
  readonly x: number;
  readonly y: number;
  /** Half the water's width here (px). */
  readonly half: number;
}

export interface BrookCourse {
  /** The water's middle line, a point every pixel or so, from the spring down. */
  readonly line: readonly CoursePoint[];
  readonly pool: { readonly x: number; readonly y: number };
  /** How far along the footbridge crosses it (px); null without one. */
  readonly bridgeAt: number | null;
  /** How far along it tumbles over a step (px). */
  readonly rapids: readonly number[];
}

/** The spring's pool: its radii (px). */
export const POOL = { rx: 11, ry: 8.5 } as const;
const HALF_WIDTH = 5;
const SWELL = 1.5;
const WANDER = 2.6;
/** How far the corners are rounded (px to each side, done twice). */
const ROUNDING = 10;
/** The water widens into the lake over this much of its end (px), by this much. */
export const MOUTH = { length: 26, widens: 6 } as const;
/** ...and runs on under it this far past the lake's first tile (px). */
const INTO_LAKE = 15;
/** A step stands this clear of the ends, the bridge and the bends (px). */
const RAPID_CLEAR = 30;
/** Where along the brook it would like its steps. */
const RAPIDS_AT = [0.34, 0.76] as const;
const SHORTEST_WITH_TWO = 260;

const rnd = (x: number, y: number, salt: number): number =>
  (hashCoords(x, y, salt) >>> 0) / HASH_RANGE;
const ease = (t: number): number => t * t * (3 - 2 * t);

/** Smooth noise from 0 to 1. */
export function brookNoise(x: number, y: number, salt: number): number {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [ease(x - cx), ease(y - cy)];
  const top = rnd(cx, cy, salt) * (1 - fx) + rnd(cx + 1, cy, salt) * fx;
  const low = rnd(cx, cy + 1, salt) * (1 - fx) + rnd(cx + 1, cy + 1, salt) * fx;
  return top * (1 - fy) + low * fy;
}

type Point = readonly [x: number, y: number];

/** The brook's tiles from the spring to the lake, in order, as their middles (px). */
function tilesDown(objects: readonly WorldObject[], spring: WorldObject): Point[] {
  const byTile = new Map(
    objects
      .filter((o) => o.kind === 'brook' || o.kind === 'brook_inlet' || o.kind === 'footbridge')
      .map((o) => [`${String(o.x)},${String(o.y)}`, o]),
  );
  const take = (x: number, y: number): WorldObject | undefined => {
    const key = `${String(x)},${String(y)}`;
    const found = byTile.get(key);
    byTile.delete(key);
    return found;
  };
  const points: Point[] = [];
  let here = take(spring.x - 1, spring.y) ?? take(spring.x + 2, spring.y);
  while (here) {
    points.push([here.x * T + T / 2, here.y * T + T / 2]);
    const { x, y }: WorldObject = here;
    here = take(x - 1, y) ?? take(x + 1, y) ?? take(x, y + 1) ?? take(x, y - 1);
  }
  return points;
}

/** A point every pixel along straight lines between `points`. */
function everyPixel(points: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1] ?? [0, 0];
    const [bx, by] = points[i] ?? [0, 0];
    const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay)));
    for (let s = 0; s < steps; s++) {
      out.push([ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps]);
    }
  }
  const last = points[points.length - 1];
  if (last) out.push(last);
  return out;
}

function rounded(line: readonly Point[]): Point[] {
  return line.map((_, i) => {
    const reach = Math.min(ROUNDING, i, line.length - 1 - i);
    let [x, y] = [0, 0];
    for (let d = -reach; d <= reach; d++) {
      const [px, py] = line[i + d] ?? [0, 0];
      x += px;
      y += py;
    }
    return [x / (2 * reach + 1), y / (2 * reach + 1)];
  });
}

/** Which way the line runs at `i` (unit length). */
export function runsAt(line: readonly { x: number; y: number }[], i: number, reach = 3): Point {
  const a = line[Math.max(0, i - reach)];
  const b = line[Math.min(line.length - 1, i + reach)];
  if (!a || !b) return [0, 1];
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return [(b.x - a.x) / length, (b.y - a.y) / length];
}

/** Steps where the brook runs straight, away from its ends and the bridge. */
function stepsIn(line: readonly CoursePoint[], bridgeAt: number | null): number[] {
  const fits = (i: number): boolean => {
    if (i < RAPID_CLEAR || i > line.length - RAPID_CLEAR) return false;
    if (bridgeAt !== null && Math.abs(i - bridgeAt) < RAPID_CLEAR) return false;
    const [ax, ay] = runsAt(line, i - T, 6);
    const [bx, by] = runsAt(line, i + T, 6);
    return ax * bx + ay * by > 0.85;
  };
  const wanted = line.length < SHORTEST_WITH_TWO ? RAPIDS_AT.slice(0, 1) : RAPIDS_AT;
  return wanted.flatMap((share) => {
    const from = Math.round(share * line.length);
    for (let d = 0; d < line.length / 6; d++) {
      const found = [from + d, from - d].find(fits);
      if (found !== undefined) return [found];
    }
    return [];
  });
}

/** The brook's course on this island; null if it has none. */
export function brookCourse(world: Pick<World, 'objects'>): BrookCourse | null {
  const spring = world.objects.find((o) => o.kind === 'brook_spring');
  if (!spring) return null;
  const down = tilesDown(world.objects, spring);
  const first = down[0];
  const last = down[down.length - 1];
  if (!first || !last || down.length < 3) return null;
  const west = first[0] < spring.x * T;
  const pool = { x: spring.x * T + (west ? 19 : 13), y: spring.y * T + 5 };
  const before = down[down.length - 2] ?? first;
  const [ax, ay] = [Math.sign(last[0] - before[0]), Math.sign(last[1] - before[1])];
  const end: Point = [last[0] + ax * INTO_LAKE, last[1] + ay * INTO_LAKE];
  const middles = everyPixel([[pool.x, pool.y], ...down, end]);
  const round = rounded(rounded(middles)).map(([x, y]) => ({ x, y }));
  const salt = spring.x * 131 + spring.y;
  const line = round.map((p, i): CoursePoint => {
    // (Its ends stay where the pool and the lake are.)
    const free = Math.min(1, i / 24, (round.length - 1 - i) / 24);
    const [dx, dy] = runsAt(round, i, 5);
    const off =
      ((brookNoise(i / 27, 0, salt) - 0.5) * 2 * WANDER +
        (brookNoise(i / 11, 5, salt) - 0.5) * 1.2) *
      free;
    const mouth = Math.max(0, 1 - (round.length - 1 - i) / MOUTH.length);
    const half =
      HALF_WIDTH +
      (brookNoise(i / 18, 9, salt) - 0.5) * 2 * SWELL * free +
      mouth ** 1.5 * MOUTH.widens;
    return { x: p.x - dy * off, y: p.y + dx * off, half };
  });
  const bridge = world.objects.find((o) => o.kind === 'footbridge');
  let bridgeAt: number | null = null;
  if (bridge) {
    const far = line.map((p) => Math.hypot(p.x - bridge.x * T - T / 2, p.y - bridge.y * T - T / 2));
    bridgeAt = far.indexOf(Math.min(...far));
  }
  return { line, pool, bridgeAt, rapids: stepsIn(line, bridgeAt) };
}

export interface StreamField {
  /** The picture's top-left on the map, and its size (px). */
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** How far along (px; negative in the pool: minus how far from its middle)... */
  readonly along: Float32Array;
  /** ...how far across (px, to the left of the flow negative)... */
  readonly across: Float32Array;
  /** ...and how far from the middle in half-widths (1 = the water's edge). */
  readonly widths: Float32Array;
}

const MARGIN = 20;
const REACH = 16;

export function streamField({ line, pool }: BrookCourse): StreamField {
  const xs = [...line.map((p) => p.x), pool.x + POOL.rx, pool.x - POOL.rx];
  const ys = [...line.map((p) => p.y), pool.y + POOL.ry, pool.y - POOL.ry];
  const left = Math.floor(Math.min(...xs)) - MARGIN;
  const top = Math.floor(Math.min(...ys)) - MARGIN;
  const width = Math.ceil(Math.max(...xs)) + MARGIN - left;
  const height = Math.ceil(Math.max(...ys)) + MARGIN - top;
  const along = new Float32Array(width * height);
  const across = new Float32Array(width * height);
  const widths = new Float32Array(width * height).fill(Infinity);
  line.forEach((p, s) => {
    const [dx, dy] = runsAt(line, s);
    const [cx, cy] = [Math.round(p.x - left), Math.round(p.y - top)];
    for (let y = Math.max(0, cy - REACH); y <= Math.min(height - 1, cy + REACH); y++) {
      for (let x = Math.max(0, cx - REACH); x <= Math.min(width - 1, cx + REACH); x++) {
        const [ox, oy] = [x + 0.5 + left - p.x, y + 0.5 + top - p.y];
        const own = Math.hypot(ox, oy) / p.half;
        const i = y * width + x;
        if (own >= (widths[i] ?? Infinity)) continue;
        widths[i] = own;
        along[i] = s;
        across[i] = (dx * oy - dy * ox < 0 ? -1 : 1) * own * p.half;
      }
    }
  });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [ox, oy] = [x + 0.5 + left - pool.x, y + 0.5 + top - pool.y];
      const round = Math.hypot(ox / POOL.rx, oy / POOL.ry);
      const i = y * width + x;
      if (round > 1.7 || round >= (widths[i] ?? Infinity) + 0.25) continue;
      widths[i] = Math.min(round, widths[i] ?? Infinity);
      along[i] = -Math.hypot(ox, oy * 1.25) - 0.01;
      across[i] = ox;
    }
  }
  return { left, top, width, height, along, across, widths };
}
