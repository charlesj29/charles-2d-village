// The spring picnic. On a dry spring afternoon whoever is free brings a blanket out under the trees
// near the village, and they sit round it till the evening, with a place left for you. Here: where
// it is laid (open grass by a tree, off the paths and everyone's way), and who goes when. Pure.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager, VillagerRole } from '../entities/villager';
import { OBJECT_REGISTRY } from '../world/objects';
import { NO_OBJECT, type World } from '../world/world';
import { TileId } from '../world/tiles';
import { activityAt } from './routine';

export interface Picnic {
  /** The blanket's top-left tile (it covers `BLANKET_TILES` each way). */
  readonly blanket: TilePoint;
  /** The villagers' places, down its two sides. */
  readonly seats: readonly Errand[];
  /** Yours: at the top, looking out over the food. */
  readonly yours: TilePoint;
}

/** Who comes, in the order of their places (each once they are free). */
export const PICNICKERS: readonly VillagerRole[] = ['keeper', 'owl', 'baker', 'lumberjack'];
export const BLANKET_TILES = 3;
/** All the ground a picnic takes up. */
export const picnicTiles = ({ blanket }: Picnic): TilePoint[] =>
  Array.from({ length: BLANKET_TILES ** 2 }, (_, i) => ({
    x: blanket.x + (i % BLANKET_TILES),
    y: blanket.y + Math.floor(i / BLANKET_TILES),
  }));
/** Nobody sets out this near the end (a fraction of the day): it would be over when they got there. */
const LAST_CALL = 0.04;
/** They finish these first (the stall, the bread, the firewood). */
const BUSY: ReadonlySet<string> = new Set(['bake', 'shop', 'firewood']);
/** How far from the well it may be (tiles). */
const WITHIN_TILES = 26;
/** A tree this near counts as "under the trees" (tiles from the blanket's edge); each tile further
 * from one is worth this many tiles further from the well. */
const TREE_WITHIN = 3;
const TREE_MATTERS = 4;
/** A tree this close below it would hide it behind its crown. */
const CLEAR_BELOW = 3;

export function picnicPlace(
  world: World,
  roam: ReadonlySet<number>,
  well: TilePoint,
  /** Places others need (errands, the play field, doorsteps): the blanket and the walk round it keep off them. */
  keepClear: ReadonlySet<number>,
): Picnic | null {
  const reached = floodFill(world, [toIndex(world, well.x, well.y)], (i) => roam.has(i));
  const free = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const i = toIndex(world, x, y);
    return (
      reached[i] === 1 &&
      world.blocked[i] === 0 &&
      world.terrain[i] === TileId.Grass &&
      !keepClear.has(i)
    );
  };
  const isTree = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : world.objects[id];
    return object !== undefined && OBJECT_REGISTRY[object.kind].category === 'tree';
  };
  let best: { blanket: TilePoint; score: number } | null = null;
  for (let y = well.y - WITHIN_TILES; y <= well.y + WITHIN_TILES; y++) {
    for (let x = well.x - WITHIN_TILES; x <= well.x + WITHIN_TILES; x++) {
      const away = Math.hypot(x + 1 - well.x, y + 1 - well.y);
      if (away > WITHIN_TILES || (best && away >= best.score)) continue;
      // The blanket and a tile all round it.
      if (!every(x - 1, y - 1, BLANKET_TILES + 2, BLANKET_TILES + 2, free)) continue;
      const below = y + BLANKET_TILES + 1;
      const hidden = !every(x - 1, below, BLANKET_TILES + 2, CLEAR_BELOW, (a, b) => !isTree(a, b));
      if (hidden) continue;
      const score = away + (treeGap(x, y, isTree) - 1) * TREE_MATTERS;
      if (!best || score < best.score) best = { blanket: { x, y }, score };
    }
  }
  if (!best) return null;
  const { x, y } = best.blanket;
  const seat = (dx: number, dy: number, facing: 'left' | 'right'): Errand => ({
    goal: { x: x + dx, y: y + dy },
    facing,
    bench: null,
    goInside: false,
    sitFacing: facing,
    onGround: true,
  });
  return {
    blanket: best.blanket,
    seats: [seat(0, 2, 'right'), seat(2, 2, 'left'), seat(0, 1, 'right'), seat(2, 1, 'left')],
    yours: { x: x + 1, y },
  };
}

function every(
  left: number,
  top: number,
  width: number,
  height: number,
  test: (x: number, y: number) => boolean,
): boolean {
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) if (!test(x, y)) return false;
  }
  return true;
}

/** How many tiles to the nearest tree (counted in rings round the blanket), at most a ring past near. */
function treeGap(x: number, y: number, isTree: (x: number, y: number) => boolean): number {
  for (let gap = 1; gap <= TREE_WITHIN; gap++) {
    const size = BLANKET_TILES + gap * 2;
    if (!every(x - gap, y - gap, size, size, (a, b) => !isTree(a, b))) return gap;
  }
  return TREE_WITHIN + 1;
}

export const onBlanket = (picnic: Picnic, tile: TilePoint): boolean =>
  tile.x >= picnic.blanket.x &&
  tile.y >= picnic.blanket.y &&
  tile.x < picnic.blanket.x + BLANKET_TILES &&
  tile.y < picnic.blanket.y + BLANKET_TILES;

/** To their place on the blanket (null: not one of them, not the time, or still at work). */
export function picnicErrand(
  picnic: Picnic,
  villager: Villager,
  time: number,
  /** When they go there, and when it breaks up (times of day). */
  from: number,
  until: number,
  schedule: IslandConfig['villagerDay'],
): Errand | null {
  const t = time - Math.floor(time);
  if (t < from || t >= until) return null;
  if (villager.activity !== 'picnic' && t > until - LAST_CALL) return null;
  const place = PICNICKERS.indexOf(villager.role);
  if (place < 0 || BUSY.has(activityAt(schedule[villager.role], t))) return null;
  return picnic.seats[place] ?? null;
}

/** Sat down on the blanket. */
export const isPicnicking = (villager: Villager): boolean =>
  villager.activity === 'picnic' && villager.atErrand && villager.sitting !== null;
