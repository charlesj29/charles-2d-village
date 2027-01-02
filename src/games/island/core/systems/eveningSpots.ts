// Where the neighbours stand of an evening: round the well, outside everybody else's places, and never
// where they would close the ring. With this many people about, whoever came last could otherwise
// not get through to their own place, or only by a long way round. Pure.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { World } from '../world/world';
import { leavesAWay } from './elbowRoom';
import { facingTowards, type Spot } from './routine';

const WAYS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
/** The ground looked at reaches this far beyond the gathering's spots (tiles). */
const MARGIN = 5;
const NO_WAY = 999;
/** Nobody's way in gets longer than this by the neighbours' standing there (steps); more on a small square. */
const DETOUR_STEPS = [4, 10, NO_WAY - 1] as const;

interface Ground {
  readonly world: World;
  readonly roam: ReadonlySet<number>;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function groundRound(
  world: World,
  roam: ReadonlySet<number>,
  gather: readonly Spot[],
): Ground | null {
  if (gather.length === 0) return null;
  const xs = gather.map((s) => s.tile.x);
  const ys = gather.map((s) => s.tile.y);
  return {
    world,
    roam,
    left: Math.min(...xs) - MARGIN,
    right: Math.max(...xs) + MARGIN,
    top: Math.min(...ys) - MARGIN,
    bottom: Math.max(...ys) + MARGIN,
  };
}

const onGround = (g: Ground, x: number, y: number): boolean =>
  x >= g.left &&
  x <= g.right &&
  y >= g.top &&
  y <= g.bottom &&
  isInBounds(g.world, x, y) &&
  g.roam.has(toIndex(g.world, x, y));

/** Where people come from: the open tile nearest the middle of each side. */
function waysIn(g: Ground): TilePoint[] {
  const middle = { x: (g.left + g.right) / 2, y: (g.top + g.bottom) / 2 };
  const across = Array.from({ length: g.right - g.left + 1 }, (_, i) => g.left + i);
  const down = Array.from({ length: g.bottom - g.top + 1 }, (_, i) => g.top + i);
  const sides: TilePoint[][] = [
    across.map((x) => ({ x, y: g.top })),
    across.map((x) => ({ x, y: g.bottom })),
    down.map((y) => ({ x: g.left, y })),
    down.map((y) => ({ x: g.right, y })),
  ];
  const away = (t: TilePoint): number => Math.hypot(t.x - middle.x, t.y - middle.y);
  return sides.flatMap((side) => {
    const [nearest] = side.filter((t) => onGround(g, t.x, t.y)).sort((a, b) => away(a) - away(b));
    return nearest ? [nearest] : [];
  });
}

/** The open ground a little further out, nearest first: for those a small square has no room for. */
function furtherOut(g: Ground, gather: readonly Spot[], avoid: ReadonlySet<number>): Spot[] {
  const near = new Set(gather.map((s) => toIndex(g.world, s.tile.x, s.tile.y)));
  const middle = { x: (g.left + g.right) / 2, y: (g.top + g.bottom) / 2 };
  const spots: Spot[] = [];
  for (let y = g.top + 1; y < g.bottom; y++) {
    for (let x = g.left + 1; x < g.right; x++) {
      const index = toIndex(g.world, x, y);
      if (!onGround(g, x, y) || near.has(index) || avoid.has(index)) continue;
      if (leavesAWay(g.world, g.roam, { x, y })) {
        spots.push({ tile: { x, y }, facing: facingTowards({ x, y }, middle) });
      }
    }
  }
  const away = ({ tile }: Spot): number => Math.hypot(tile.x - middle.x, tile.y - middle.y);
  return spots.sort((a, b) => away(a) - away(b));
}

/** Side by side they are a wall: whoever comes after has to go round the lot of them. */
const shoulderToShoulder = (a: TilePoint, b: TilePoint): boolean =>
  Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

/** Steps from there up to each of the places, with everyone else already standing at theirs. */
function stepsTo(g: Ground, from: TilePoint, places: readonly TilePoint[]): number[] {
  const at = (t: TilePoint): number => toIndex(g.world, t.x, t.y);
  const stood = new Set(places.map(at));
  const steps = new Map<number, number>([[at(from), 0]]);
  const queue = [from];
  for (const tile of queue) {
    const next = (steps.get(at(tile)) ?? 0) + 1;
    for (const [dx, dy] of WAYS) {
      const to = { x: tile.x + dx, y: tile.y + dy };
      if (!onGround(g, to.x, to.y) || steps.has(at(to))) continue;
      steps.set(at(to), next);
      // (Up to somebody's place, but not on through them.)
      if (!stood.has(at(to))) queue.push(to);
    }
  }
  return places.map((place) => steps.get(at(place)) ?? NO_WAY);
}

/**
 * `count` of the gathering's spots (nearest first) that leave everyone their way in: `evenings` are
 * the places the others have, on each kind of evening. Fewer, if there isn't the room.
 */
export function eveningSpots(
  world: World,
  roam: ReadonlySet<number>,
  gather: readonly Spot[],
  evenings: readonly (readonly TilePoint[])[],
  /** Nobody waits here (the doorsteps, the benches). */
  avoid: ReadonlySet<number>,
  count: number,
): Spot[] {
  const ground = groundRound(world, roam, gather);
  if (!ground) return [];
  const starts = waysIn(ground);
  const before = evenings.map((places) => starts.map((from) => stepsTo(ground, from, places)));
  const taken = new Set(evenings.flat().map((t) => toIndex(world, t.x, t.y)));
  const found: Spot[] = [];
  const roomy = (added: readonly TilePoint[], detour: number): boolean =>
    evenings.every((places, e) => {
      const ways = starts.map((from) => stepsTo(ground, from, [...places, ...added]));
      // (A way in from one side will do for the neighbours themselves.)
      const reached = added.every((_, i) => ways.some((w) => (w[places.length + i] ?? 0) < NO_WAY));
      const asBefore = (steps: number, from: number, i: number): boolean => {
        const was = before[e]?.[from]?.[i];
        return was === undefined || steps <= Math.min(NO_WAY, was + detour);
      };
      return (
        reached && ways.every((way, from) => way.every((steps, i) => asBefore(steps, from, i)))
      );
    });
  const [short, ...longer] = DETOUR_STEPS;
  const further = furtherOut(ground, gather, avoid);
  const tries = [
    { from: gather, detour: short, apart: true },
    { from: further, detour: short, apart: true },
    { from: gather, detour: short, apart: false },
    { from: further, detour: short, apart: false },
    ...longer.map((detour) => ({ from: gather, detour, apart: false })),
  ];
  const others = evenings.flat();
  for (const { from, detour, apart } of tries) {
    for (const spot of from) {
      if (found.length >= count) return found;
      const index = toIndex(world, spot.tile.x, spot.tile.y);
      if (found.includes(spot) || taken.has(index) || avoid.has(index)) continue;
      if (
        apart &&
        [...others, ...found.map((s) => s.tile)].some((t) => shoulderToShoulder(t, spot.tile))
      )
        continue;
      if (
        roomy(
          [...found, spot].map((s) => s.tile),
          detour,
        )
      )
        found.push(spot);
    }
  }
  return found;
}
