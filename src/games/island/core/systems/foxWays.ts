// The fox's ways about the island (the deer's and the hedgehog's too): over open ground in eight directions, hopping a
// fence where one is in its way, and keeping clear of anybody about. And the fox's places: the dens (behind the trunk of
// a big tree near the village, where the crown hides it whole) and the spots in the village where
// it may stop for a sniff. Pure.
import { isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import { IndexMinHeap } from '@/shared/engine/pathfinding';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { isLandTile } from '../world/tiles';
import { villageTiles, wanderTiles } from '../world/village';
import type { World } from '../world/world';

/** A point on the fox's way (map px); `leap`: it gets there in one jump, over a fence. */
export interface Waypoint {
  readonly x: number;
  readonly y: number;
  readonly leap: boolean;
}

/** Behind a tree: the spot itself (map px, hidden by the crown) and the open tile it's reached from. */
export interface Den {
  readonly tile: number;
  readonly x: number;
  readonly y: number;
}

export interface FoxPlaces {
  readonly dens: readonly Den[];
  /** Village tiles it may stop on (open to view). */
  readonly stops: readonly number[];
  /** Those right by something with an interesting smell, and what (villagers name it). */
  readonly sniffs: ReadonlyMap<number, SniffedKind>;
}

/** Things in the village a fox likes to sniff round. */
export const SNIFFED_KINDS = [
  'house_bakery',
  'market_stall',
  'well',
  'post_office',
  'notice_board',
] as const;
export type SniffedKind = (typeof SNIFFED_KINDS)[number];
/** It sniffs at something from the tiles right round it (tiles from its edge to theirs). */
const SNIFF_REACH = 1;

/** Somebody to keep clear of: going within `tiles` of them costs, right beside them is out. */
export interface Scare {
  readonly x: number;
  readonly y: number;
  readonly tiles: number;
}

/** The cheapest way from one tile to everywhere else. */
export interface FoxWays {
  readonly from: number;
  readonly cost: Float64Array;
  readonly parent: Int32Array;
}

/** Trees whose crown hides a fox standing right behind the trunk (two tiles wide there). */
const DEN_TREES: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['tree_oak', 'tree_giant']);
/** In the den its feet are this far above the trunk's tile (px): low enough to be hidden whole. */
const DEN_FOOT_PX = 1;
/** A leap costs a little more than walking the two tiles: over a fence rather than round it. */
const LEAP_COST = 2.6;
/** Each tile further into somebody's surroundings costs this much more. */
const SCARE_COST = 5;
/** Nobody is brushed past: this near (tiles) is out. */
const TOO_NEAR_TILES = 1.2;

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

export const isOpen = (world: World, x: number, y: number): boolean => {
  if (!isInBounds(world, x, y)) return false;
  const tile = toIndex(world, x, y);
  return world.blocked[tile] === 0 && isLandTile(world.terrain[tile] ?? 0);
};

const isFence = (world: World, x: number, y: number): boolean =>
  isInBounds(world, x, y) &&
  world.objects[world.occupancy[toIndex(world, x, y)] ?? -1]?.kind === 'fence';

/** The dens an island has: behind every big leafy tree with open ground there. */
export function densBehindTrees(world: World, tileSizePx: number): Den[] {
  const dens: Den[] = [];
  for (const { kind, x, y } of world.objects) {
    if (!DEN_TREES.has(kind)) continue;
    const behind = y - 1;
    // (Both tiles behind the trunk open: it stands in the middle, across the two of them.)
    if (!isOpen(world, x, behind) || !isOpen(world, x + 1, behind)) continue;
    const { width } = OBJECT_REGISTRY[kind].footprint;
    dens.push({
      tile: toIndex(world, x, behind),
      x: (x + width / 2) * tileSizePx,
      y: y * tileSizePx - DEN_FOOT_PX,
    });
  }
  return dens;
}

/** Where the fox hides and where it stops, `denTiles` (from, to) tiles outside the village. */
export function foxPlaces(
  world: World,
  denTiles: { readonly min: number; readonly max: number },
  tileSizePx: number,
): FoxPlaces {
  if (!world.village) return { dens: [], stops: [], sniffs: new Map() };
  const village = villageTiles(world.village, world).map((tile) => pointOf(world, tile));
  const dens = densBehindTrees(world, tileSizePx).filter((den) => {
    const { x, y } = pointOf(world, den.tile);
    const away = Math.min(...village.map((v) => Math.hypot(v.x - x, v.y - y - 1)));
    return away >= denTiles.min && away <= denTiles.max;
  });
  // (In plain view: nothing solid right in front of it.)
  const stops = wanderTiles(world).filter((tile) => {
    const { x, y } = pointOf(world, tile);
    return isOpen(world, x, y) && isOpen(world, x, y + 1);
  });
  const sniffs = new Map<number, SniffedKind>();
  for (const tile of stops) {
    const kind = sniffedFrom(world, pointOf(world, tile));
    if (kind) sniffs.set(tile, kind);
  }
  return { dens, stops, sniffs };
}

/** What there is to sniff at right beside a tile, if anything. */
function sniffedFrom(world: World, { x, y }: TilePoint): SniffedKind | null {
  for (const object of world.objects) {
    const kind = SNIFFED_KINDS.find((k) => k === object.kind);
    if (!kind) continue;
    const { width, height } = OBJECT_REGISTRY[kind].footprint;
    const across = Math.max(object.x - x, x - (object.x + width - 1));
    const along = Math.max(object.y - y, y - (object.y + height - 1));
    if (Math.max(across, along) <= SNIFF_REACH) return kind;
  }
  return null;
}

/** The cheapest ways from a tile, round `blocked` tiles and well clear of everybody in `scares`. */
export function foxWays(
  world: World,
  from: number,
  blocked: ReadonlySet<number>,
  scares: readonly Scare[],
): FoxWays {
  const cells = world.width * world.height;
  const cost = new Float64Array(cells).fill(Infinity);
  const parent = new Int32Array(cells).fill(-1);
  const heap = new IndexMinHeap(cost);
  const open = (x: number, y: number): boolean =>
    isOpen(world, x, y) && !blocked.has(toIndex(world, x, y));
  const scaryCost = (x: number, y: number): number => {
    let extra = 0;
    for (const scare of scares) {
      const away = Math.hypot(x - scare.x, y - scare.y);
      if (away < TOO_NEAR_TILES) return Infinity;
      if (away < scare.tiles) extra += (scare.tiles - away) * SCARE_COST;
    }
    return extra;
  };
  const reach = (current: number, x: number, y: number, step: number): void => {
    const next = toIndex(world, x, y);
    const total = (cost[current] ?? Infinity) + step + scaryCost(x, y);
    if (total >= (cost[next] ?? Infinity)) return;
    cost[next] = total;
    parent[next] = current;
    heap.push(next);
  };
  cost[from] = 0;
  heap.push(from);
  for (let current = heap.pop(); current !== undefined; current = heap.pop()) {
    const { x, y } = pointOf(world, current);
    for (const [dx, dy] of STEPS) {
      const diagonal = dx !== 0 && dy !== 0;
      if (open(x + dx, y + dy)) {
        // (Never cutting a corner of something solid.)
        if (diagonal && (!open(x + dx, y) || !open(x, y + dy))) continue;
        reach(current, x + dx, y + dy, diagonal ? Math.SQRT2 : 1);
      } else if (!diagonal && isFence(world, x + dx, y + dy) && open(x + dx * 2, y + dy * 2)) {
        reach(current, x + dx * 2, y + dy * 2, LEAP_COST);
      }
    }
  }
  return { from, cost, parent };
}

/** The way to a tile, without the tile it starts on (null: no way there). */
export function wayTo(
  world: World,
  ways: FoxWays,
  goal: number,
  tileSizePx: number,
): Waypoint[] | null {
  if (!Number.isFinite(ways.cost[goal] ?? Infinity)) return null;
  const way: Waypoint[] = [];
  for (let tile = goal; tile !== ways.from;) {
    const before = ways.parent[tile] ?? -1;
    if (before < 0) return null;
    const at = pointOf(world, tile);
    const was = pointOf(world, before);
    const leap = Math.abs(at.x - was.x) === 2 || Math.abs(at.y - was.y) === 2;
    way.push({ x: (at.x + 0.5) * tileSizePx, y: (at.y + 0.5) * tileSizePx, leap });
    tile = before;
  }
  return way.reverse();
}

function pointOf(world: World, tile: number): TilePoint {
  return { x: tile % world.width, y: Math.floor(tile / world.width) };
}
