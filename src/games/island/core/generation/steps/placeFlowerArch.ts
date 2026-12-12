import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../../world/objects';
import { getDoorFrontTile } from '../../world/world';
import type { GenerationContext, GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { reachedFromCabin, staysConnected } from '../quietSpots';
import { validateMap } from '../validate';
import {
  canClear,
  isGrassAt,
  isPathAt,
  objectAt,
  pathsNearGate,
  reachesInto,
  wayFromCottage,
} from '../villageWay';

/** It reaches this many rows up above its posts: nothing people built may stand behind it. */
const RISES_ROWS = 3;
/** Trees this many rows below it would hide it: they make way. */
const CLEAR_BELOW_ROWS = 2;

/** Room for the arch over this path tile: the path runs straight through, up and down the screen. */
function fits(context: GenerationContext, { x, y }: TilePoint): boolean {
  for (const dy of [-1, 0, 1]) if (!isPathAt(context, x, y + dy)) return false;
  if (objectAt(context, x, y) !== null) return false;
  // (Not squeezed up against a house or a fence either.)
  if (!canClear(context, x - 2, y) || !canClear(context, x + 2, y)) return false;
  for (const side of [x - 1, x + 1]) {
    if (!isGrassAt(context, side, y)) return false;
    for (let row = y - RISES_ROWS; row <= y + CLEAR_BELOW_ROWS; row++) {
      if (!canClear(context, side, row)) return false;
    }
  }
  return true;
}

/** The island with the arch over a path tile (flowers, rocks and trees in its way are cleared). */
function withArch(context: GenerationContext, { x, y }: TilePoint): GenerationContext {
  const layer = objectLayerWithout(
    context,
    (o) =>
      reachesInto(o, x - 1, y, x + 1, y) ||
      (OBJECT_REGISTRY[o.kind].category === 'tree' &&
        reachesInto(o, x - 1, y - 1, x + 1, y + CLEAR_BELOW_ROWS)),
  );
  addObject(layer, 'arch_left', x - 1, y);
  addObject(layer, 'arch_top', x, y);
  addObject(layer, 'arch_right', x + 1, y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
}

/**
 * The flower arch at the way into the village: over the path from the cottage, as near the entrance
 * as it fits, else over another path by it. It faces the viewer, so it stands where the path runs up
 * and down. An island without such a spot has none. Comes late and takes no randomness, so nothing
 * else moves.
 */
export const placeFlowerArch: GenerationStep = (context) => {
  const { cabin, village, config, size } = context;
  if (!cabin || !village) return context;
  const reach = config.village.archReachTiles;
  const spots = [...wayFromCottage(context).slice(0, reach), ...pathsNearGate(context, reach)];
  const spawn = getDoorFrontTile(cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  const reached = reachedFromCabin(context);
  for (const spot of spots) {
    if (!fits(context, spot)) continue;
    const posts = new Set([spot.x - 1, spot.x + 1].map((x) => toIndex(size, x, spot.y)));
    if (!staysConnected(context, reached, posts)) continue;
    const next = withArch(context, spot);
    if (issues(next).every((code) => before.has(code))) return next;
  }
  return context;
};
