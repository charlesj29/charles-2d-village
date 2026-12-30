// How the children and the puppy get about: tile to tile along a found path, at
// their own pace, facing the way they go, round anybody standing in the way
// (they wait a moment for someone stepping in front, then go round). Pure.
import { toIndex, toPoint, type TilePoint } from '@/shared/engine/grid';
import { findPath } from '@/shared/engine/pathfinding';
import type { World } from '../world/world';

export type MateFacing = 'left' | 'right' | 'up' | 'down';

/** Something that walks the village: one of the children or the puppy. */
export interface Mate {
  /** Map pixels: the middle of the feet. */
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  facing: MateFacing;
  /** Tiles still to walk through (indexes), nearest first. */
  route: number[];
  /** Walking pace (map pixels per second). */
  speedPx: number;
  moving: boolean;
  /** The other playmates' tiles, kept clear too (and the ones they are stepping onto). */
  avoid: readonly number[];
  /** Seconds spent waiting for someone to step out of the way. */
  waitTime: number;
  /** Seconds left of stepping past somebody who sits in the only way home (the cat, say). */
  squeezing: number;
}

/** Where the playmates may walk: open, walkable ground. */
export interface Ground {
  readonly world: World;
  readonly walkable: ReadonlySet<number>;
  readonly tileSizePx: number;
  /** The tiles other people and animals stand on now (refilled every step). */
  readonly occupied: ReadonlySet<number>;
  /** Tiles to pass through but never stop on: the village doors (their people come and go), and
   * everybody's places by the dock. */
  readonly keepClear: Set<number>;
}

export function tileOf(mate: Pick<Mate, 'x' | 'y'>, ground: Ground): number {
  const { world, tileSizePx } = ground;
  return toIndex(world, Math.floor(mate.x / tileSizePx), Math.floor(mate.y / tileSizePx));
}

export function centreOf(tile: number, ground: Ground): { x: number; y: number } {
  const p = toPoint(ground.world, tile);
  return { x: (p.x + 0.5) * ground.tileSizePx, y: (p.y + 0.5) * ground.tileSizePx };
}

export function tileDistance(a: number, b: number, ground: Ground): number {
  const pa = toPoint(ground.world, a);
  const pb = toPoint(ground.world, b);
  return Math.hypot(pa.x - pb.x, pa.y - pb.y);
}

/** A way through somebody counts as this many tiles more. */
const THROUGH_COST = 40;

/**
 * Sets off for a tile (false if there's no way there). Already there counts as a way. `through`:
 * rather past somebody in the only way than not at all.
 */
export function routeTo(mate: Mate, goal: number, ground: Ground, through = false): boolean {
  const start = tileOf(mate, ground);
  if (start === goal) {
    mate.route = [];
    return true;
  }
  const cost = (index: number): number => {
    if (index === start || index === goal)
      return ground.walkable.has(index) || index === start ? 1 : Infinity;
    if (!ground.walkable.has(index)) return Infinity;
    return !isTaken(mate, index, ground) ? 1 : through ? THROUGH_COST : Infinity;
  };
  const path = findPath(ground.world, start, goal, cost);
  mate.route = path ? path.slice(1) : [];
  return path !== null;
}

/** Somebody (or another playmate) stands on this tile. */
const isTaken = (mate: Mate, tile: number, ground: Ground): boolean =>
  ground.occupied.has(tile) || mate.avoid.includes(tile);

/** Wait this long for someone to step aside, then go round; give up on a taken goal after this. */
const REROUTE_SECONDS = 0.6;
const GIVE_UP_SECONDS = 3;

/** Faces from one point towards another (by the bigger offset). */
export function facingTowards(
  from: { x: number; y: number },
  to: { x: number; y: number },
): MateFacing {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

/** One fixed step along the route; true once there is no route left (arrived). */
export function stepAlong(mate: Mate, stepSeconds: number, ground: Ground): boolean {
  const next = mate.route[0];
  if (next === undefined) {
    mate.moving = false;
    return true;
  }
  // Somebody has stepped onto the next tile: wait, then go round (or, at the goal, settle short).
  if (next !== tileOf(mate, ground) && isTaken(mate, next, ground)) {
    mate.moving = false;
    mate.waitTime += stepSeconds;
    const goal = mate.route.at(-1);
    if (mate.waitTime >= GIVE_UP_SECONDS || goal === undefined) {
      mate.waitTime = 0;
      mate.route = [];
      return true;
    }
    // Once, after a short wait: try a way round them.
    const waited = mate.waitTime;
    if (waited - stepSeconds < REROUTE_SECONDS && waited >= REROUTE_SECONDS && goal !== next) {
      routeTo(mate, goal, ground);
      mate.waitTime = waited;
    }
    return false;
  }
  mate.waitTime = 0;
  const target = centreOf(next, ground);
  const dx = target.x - mate.x;
  const dy = target.y - mate.y;
  const distance = Math.hypot(dx, dy);
  const reach = mate.speedPx * stepSeconds;
  mate.moving = true;
  if (distance > 0) mate.facing = facingTowards(mate, target);
  if (distance <= reach) {
    mate.x = target.x;
    mate.y = target.y;
    mate.route.shift();
    if (mate.route.length === 0) {
      mate.moving = false;
      return true;
    }
    return false;
  }
  mate.x += (dx / distance) * reach;
  mate.y += (dy / distance) * reach;
  return false;
}

/** Waiting this long on the way home, they step past; for about as long as that takes. */
const SQUEEZE_AFTER_SECONDS = 1.2;
const SQUEEZE_SECONDS = 1;
const NOBODY: ReadonlySet<number> = new Set();

/** One fixed step home: past somebody sitting in the only way, if they don't move. */
export function stepHome(mate: Mate, stepSeconds: number, ground: Ground): boolean {
  if (mate.waitTime >= SQUEEZE_AFTER_SECONDS) mate.squeezing = SQUEEZE_SECONDS;
  mate.squeezing = Math.max(0, mate.squeezing - stepSeconds);
  if (mate.squeezing <= 0) return stepAlong(mate, stepSeconds, ground);
  mate.avoid = [];
  return stepAlong(mate, stepSeconds, { ...ground, occupied: NOBODY });
}

const SIDES: readonly TilePoint[] = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** A walkable tile right beside `tile`, the one nearest `from` (null if boxed in). */
export function besideTile(
  tile: number,
  from: { x: number; y: number },
  ground: Ground,
  /** Where the other playmates are. */
  avoid: readonly number[] = [],
): number | null {
  const p = toPoint(ground.world, tile);
  let best: number | null = null;
  let bestDistance = Infinity;
  for (const side of SIDES) {
    const x = p.x + side.x;
    const y = p.y + side.y;
    if (x < 0 || y < 0 || x >= ground.world.width || y >= ground.world.height) continue;
    const index = toIndex(ground.world, x, y);
    if (!ground.walkable.has(index) || ground.occupied.has(index) || ground.keepClear.has(index)) {
      continue;
    }
    if (avoid.includes(index)) continue;
    const c = centreOf(index, ground);
    const distance = Math.hypot(c.x - from.x, c.y - from.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  return best;
}
