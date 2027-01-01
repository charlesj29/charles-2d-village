// Where the squirrels live: the trees they can run up, and the spots on the ground round each one's home. From every
// spot a straight, clear dash leads up some tree, so a squirrel is never caught out in the open. Pure.
import { isInBounds, toIndex } from '@/shared/engine/grid';
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY, type ObjectKind } from '../world/objects';
import { TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import type { World } from '../world/world';
import type { Spot } from './bodies';
import { isOpen } from './foxWays';

/** A tree to run up: the foot of its trunk (map px), and how far up its leaves begin (px). */
export interface ClimbTree extends Spot {
  readonly leavesPx: number;
}

export interface SquirrelHome {
  readonly home: ClimbTree;
  /** Trees within its reach, its own included. */
  readonly trees: readonly ClimbTree[];
  /** Where it may stop on the ground. */
  readonly spots: readonly Spot[];
}

/** How far up each kind's trunk shows before the leaves hide it (px). A pine's branches reach the ground. */
const LEAVES_PX: Partial<Record<ObjectKind, number>> = {
  tree_oak: 9,
  tree_giant: 13,
  tree_small: 12,
};
/** On the ground before the trunk it stands this far below the foot (px), in front of the tree. */
export const BEFORE_TRUNK_PX = 2;
/** A dash looks where it goes this often, this far to either side (px). */
const LOOK_EVERY_PX = 3;
const HALF_WIDTH_PX = 4;
const HOMES_SALT = 0x5c1e;
/** Fewer spots than this round a tree, and it is no home. */
const FEWEST_SPOTS = 6;

/** The ground right before a trunk, where the climbing starts and ends. */
export const beforeTrunk = (tree: ClimbTree): Spot => ({ x: tree.x, y: tree.y + BEFORE_TRUNK_PX });

/** Nothing solid (and no water) on the straight line between two spots. */
export function clearDash(world: World, from: Spot, to: Spot, tileSizePx: number): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / LOOK_EVERY_PX));
  for (let i = 0; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = Math.floor((from.y + ((to.y - from.y) * i) / steps) / tileSizePx);
    for (const side of [-HALF_WIDTH_PX, HALF_WIDTH_PX]) {
      if (!isOpen(world, Math.floor((x + side) / tileSizePx), y)) return false;
    }
  }
  return true;
}

function climbTrees(world: World, depth: Float32Array, tileSizePx: number): ClimbTree[] {
  const trees: ClimbTree[] = [];
  for (const { kind, x, y } of world.objects) {
    const leavesPx = LEAVES_PX[kind];
    if (leavesPx === undefined || (depth[toIndex(world, x, y)] ?? 0) <= 0) continue;
    const { width } = OBJECT_REGISTRY[kind].footprint;
    const tree = { x: (x + width / 2) * tileSizePx, y: (y + 1) * tileSizePx, leavesPx };
    const foot = beforeTrunk(tree);
    if (clearDash(world, foot, foot, tileSizePx)) trees.push(tree);
  }
  return trees;
}

/** Open grass out of the village and in view: no crown right in front of it. */
function groundSpots(
  world: World,
  keepOff: ReadonlySet<number>,
  home: ClimbTree,
  roamTiles: number,
  tileSizePx: number,
): Spot[] {
  const spots: Spot[] = [];
  const [hx, hy] = [Math.floor(home.x / tileSizePx), Math.floor(home.y / tileSizePx)];
  for (let y = hy - roamTiles; y <= hy + roamTiles; y++) {
    for (let x = hx - roamTiles; x <= hx + roamTiles; x++) {
      if (!isInBounds(world, x, y) || Math.hypot(x - hx, y - hy) > roamTiles) continue;
      const tile = toIndex(world, x, y);
      if (keepOff.has(tile) || world.terrain[tile] !== TileId.Grass) continue;
      if (!isOpen(world, x, y) || !isOpen(world, x, y + 1)) continue;
      spots.push({ x: (x + 0.5) * tileSizePx, y: (y + 0.5) * tileSizePx });
    }
  }
  return spots;
}

/** The homes, spread over the woods: the first by where you arrive, the rest anywhere. */
export function squirrelHomes(
  world: World,
  depth: Float32Array,
  keepOff: ReadonlySet<number>,
  settings: IslandConfig['squirrels'],
  tileSizePx: number,
): SquirrelHome[] {
  const rng = createRng(world.generationSeed ^ HOMES_SALT);
  const trees = climbTrees(world, depth, tileSizePx);
  const offLimits = new Set([
    ...keepOff,
    ...(world.village ? villageTiles(world.village, world) : []),
  ]);
  const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y) / tileSizePx;
  const arrival = {
    x: (world.spawn.x + 0.5) * tileSizePx,
    y: (world.spawn.y + 0.5) * tileSizePx,
  };
  const byArrival = [...trees].sort((a, b) => apart(a, arrival) - apart(b, arrival));
  const anywhere = trees
    .map((tree) => ({ tree, order: rng.next() }))
    .sort((a, b) => a.order - b.order)
    .map(({ tree }) => tree);
  const homes: SquirrelHome[] = [];
  const settle = (candidates: readonly ClimbTree[], upTo: number): void => {
    for (const home of candidates) {
      if (homes.length >= upTo) return;
      if (homes.some((other) => apart(home, other.home) < settings.gapTiles)) continue;
      const near = trees.filter((tree) => apart(tree, home) <= settings.roamTiles);
      const spots = groundSpots(world, offLimits, home, settings.roamTiles, tileSizePx).filter(
        (spot) => near.some((tree) => clearDash(world, spot, beforeTrunk(tree), tileSizePx)),
      );
      const reachable = spots.filter((spot) =>
        clearDash(world, beforeTrunk(home), spot, tileSizePx),
      );
      if (reachable.length >= FEWEST_SPOTS) homes.push({ home, trees: near, spots });
    }
  };
  settle(byArrival, Math.min(1, settings.count));
  settle(anywhere, settings.count);
  return homes;
}
