import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { getDoorFrontTile } from '../../world/world';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { clearsForGlade, makesWay, reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';
import {
  canClear,
  isGrassAt,
  isPathAt,
  objectAt,
  reachesInto,
  wayFromCottage,
  wayToWell,
} from '../villageWay';

/** A tree, then the next this many tiles on (its crown is two tiles wide and a bit more tall). */
const EVERY_TILES = 3;
/**
 * How far from the path they stand, so the crowns frame it and never hide who walks there: beside a
 * path that runs up the screen, and above and below one that runs across (a crown reaches up).
 */
const BESIDE = 2;
const ABOVE = 2;
const BELOW = 3;
/** Tiles a crown covers: one either side of the trunk, two rows up. */
const CROWN_SIDE = 1;
const CROWN_UP = 2;
/** A tree right below would hide the trunk. */
const CLEAR_BELOW = 1;

/** The path's straight runs: where a pair of trees would stand, either side of a tile of it. */
function pairAt(context: GenerationContext, { x, y }: TilePoint): TilePoint[] {
  const path = (dx: number, dy: number): boolean => isPathAt(context, x + dx, y + dy);
  if (!path(0, 0)) return [];
  const upDown = path(0, -1) && path(0, 1);
  const across = path(-1, 0) && path(1, 0);
  if (upDown === across) return [];
  return upDown
    ? [
        { x: x - BESIDE, y },
        { x: x + BESIDE, y },
      ]
    : [
        { x, y: y - ABOVE },
        { x, y: y + BELOW },
      ];
}

/**
 * Room for a tree: grass to stand on, no path under its crown, and nothing there but wild growth,
 * which makes way (but not for a second tree of the lane's).
 */
function hasRoom(context: GenerationContext, { x, y }: TilePoint): boolean {
  if (!isGrassAt(context, x, y)) return false;
  for (let dy = -CROWN_UP; dy <= CLEAR_BELOW; dy++) {
    for (let dx = -CROWN_SIDE; dx <= CROWN_SIDE; dx++) {
      if (!canClear(context, x + dx, y + dy)) return false;
      if (objectAt(context, x + dx, y + dy)?.kind === 'tree_blossom') return false;
      if (dy <= 0 && isPathAt(context, x + dx, y + dy)) return false;
    }
  }
  return true;
}

function withTree(context: GenerationContext, { x, y }: TilePoint): GenerationContext {
  // (Flowers and tufts may stay under the crown; trees, bushes and rocks would crowd it.)
  const layer = objectLayerWithout(
    context,
    (o) =>
      reachesInto(o, x, y, x, y) ||
      (clearsForGlade(o) &&
        !makesWay(o) &&
        reachesInto(o, x - CROWN_SIDE, y - CROWN_UP, x + CROWN_SIDE, y + CLEAR_BELOW)),
  );
  addObject(layer, 'tree_blossom', x, y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * Plants pairs of cherry trees along one stretch of the way, evenly spaced: a pair where both sides
 * have room (looking a tile ahead for one), else a single tree on the side that does. `trunks`: the
 * lane's trees so far (nobody walks through those).
 */
function plantAlong(
  context: GenerationContext,
  way: readonly TilePoint[],
  reached: Uint8Array,
  trunks: Set<number>,
  most: number,
): { context: GenerationContext; planted: number } {
  let island = context;
  let planted = 0;
  const free = (tile: TilePoint | undefined): TilePoint[] =>
    tile ? pairAt(island, tile).filter((spot) => hasRoom(island, spot)) : [];
  for (let i = 0; i < way.length && planted < most;) {
    const here = free(way[i]);
    const next = here.length < 2 ? free(way[i + 1]) : [];
    const at = next.length > here.length ? i + 1 : i;
    const spots = at === i ? here : next;
    let grew = false;
    for (const spot of spots) {
      if (planted >= most) break;
      const trunk = toIndex(context.size, spot.x, spot.y);
      if (!staysConnected(island, reached, new Set([...trunks, trunk]))) continue;
      island = withTree(island, spot);
      trunks.add(trunk);
      planted++;
      grew = true;
    }
    i = at + (grew ? EVERY_TILES : 1);
  }
  return { context: island, planted };
}

/**
 * The blossom lane: cherry trees either side of the walk up to the village, from its entrance out
 * towards the cottage, and on in to the well if there are trees left. An island with room for only a
 * few has none (two trees are no lane). Comes late and takes no randomness, so nothing else moves.
 */
export const plantBlossomLane: GenerationStep = (context) => {
  const { cabin, village, config } = context;
  if (!cabin || !village) return context;
  const { laneTiles, laneMostTrees, laneLeastTrees } = config.village;
  const reached = reachedFromCabin(context);
  const trunks = new Set<number>();
  const outside = wayFromCottage(context).slice(0, laneTiles);
  const lane = plantAlong(context, outside, reached, trunks, laneMostTrees);
  const all = plantAlong(
    lane.context,
    wayToWell(context).slice(1, laneTiles),
    reached,
    trunks,
    laneMostTrees - lane.planted,
  );
  if (lane.planted + all.planted < laneLeastTrees) return context;
  const spawn = getDoorFrontTile(cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  return issues(all.context).every((code) => before.has(code)) ? all.context : context;
};
