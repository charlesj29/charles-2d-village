import { EIGHT_DIRECTIONS, forEachNeighbor, isInBounds, toIndex } from '@/shared/engine/grid';
import { createFractalNoise2D } from '@/shared/engine/noise';
import { findPath } from '@/shared/engine/pathfinding';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type WorldObject } from '../../world/world';
import { createStepRng, type GenerationContext, type GenerationStep } from '../context';
import { objectLayerWithout } from '../objectLayer';
import { makesWay } from '../quietSpots';

/** Where every way leads: below the well, or the cottage's door on an island without a village. */
function heartOf({ size, objects, cabin }: GenerationContext): number | null {
  const well = objects.find((object) => object.kind === 'well');
  if (well) return toIndex(size, well.x, well.y + OBJECT_REGISTRY.well.footprint.height);
  if (!cabin) return null;
  const door = getDoorFrontTile(cabin);
  return toIndex(size, door.x, door.y);
}

/** Trees somebody planted: the lane into the village and the orchard. No path runs under them. */
const PLANTED: ReadonlySet<string> = new Set(['tree_blossom', 'tree_apple']);
/** A tree's crown hides this many rows behind its trunk, and a tile to either side. */
const CROWN_ROWS = 2;
/** What a step behind a wild tree costs on top: the path shows, rather than running behind it. */
const HIDDEN_COST = 3;

/** What walking behind the trees costs, tile by tile. */
function behindTrees({ size, objects }: GenerationContext): Float32Array {
  const costs = new Float32Array(size.width * size.height);
  for (const { kind, x, y } of objects) {
    if (OBJECT_REGISTRY[kind].category !== 'tree') continue;
    const cost = PLANTED.has(kind) ? Infinity : HIDDEN_COST;
    for (let ty = y - CROWN_ROWS; ty <= y; ty++) {
      for (let tx = x - 1; tx <= x + 1; tx++) {
        if (!isInBounds(size, tx, ty)) continue;
        const i = toIndex(size, tx, ty);
        costs[i] = Math.max(costs[i] ?? 0, cost);
      }
    }
  }
  return costs;
}

/**
 * A worn path from every door that has none (the inn, the post office, the farm...) to the village,
 * joining the trails that are there. It winds round whatever stands in its way; only flowers and
 * grass tufts give way to it. Comes after the last building, so nothing else moves.
 */
export const layDoorPaths: GenerationStep = (context) => {
  const { size, objects, occupancy } = context;
  const settings = context.config.paths;
  const heart = heartOf(context);
  if (heart === null) return context;

  const meander = createFractalNoise2D(
    createStepRng(context, 'layDoorPaths').next,
    settings.meanderNoise,
  );
  const terrain = context.terrain.slice();
  const reserved = context.reserved.slice();
  const trodden = new Set<number>();
  const hidden = behindTrees(context);

  const nearLedge = (index: number): boolean => {
    let near = false;
    forEachNeighbor(size, index, EIGHT_DIRECTIONS, (n) => {
      near ||= terrain[n] === TileId.Cliff;
    });
    return near;
  };
  /** Something you can't walk a path over (the footbridge carries one already). */
  const inTheWay = (index: number): boolean => {
    const id = occupancy[index] ?? NO_OBJECT;
    const object = id === NO_OBJECT ? undefined : objects[id];
    return object !== undefined && object.kind !== 'footbridge' && !makesWay(object);
  };
  const stepCost = (index: number): number => {
    const id = terrain[index];
    const onTrail = id === TileId.Path || id === TileId.Dock;
    if (inTheWay(index)) return Infinity;
    if (onTrail) return settings.existingPathCost;
    const extra =
      meander(index % size.width, Math.floor(index / size.width)) * settings.doorMeanderStrength +
      (hidden[index] ?? 0);
    // (A path never runs along a drop.)
    if (id === TileId.Grass) return nearLedge(index) ? Infinity : settings.grassCost + extra;
    return id === TileId.Sand ? settings.sandCost + extra : Infinity;
  };

  for (const object of objects) {
    if (!OBJECT_REGISTRY[object.kind].door) continue;
    const door = getDoorFrontTile(object);
    const start = toIndex(size, door.x, door.y);
    if (terrain[start] === TileId.Path) continue;
    for (const index of findPath(size, start, heart, stepCost, settings.existingPathCost) ?? []) {
      reserved[index] = 1;
      if (terrain[index] !== TileId.Grass) continue;
      terrain[index] = TileId.Path;
      trodden.add(index);
    }
  }
  if (trodden.size === 0) return context;

  const underfoot = (object: WorldObject): boolean =>
    makesWay(object) && trodden.has(toIndex(size, object.x, object.y));
  const layer = objectLayerWithout(context, underfoot);
  return { ...context, terrain, reserved, objects: layer.objects, occupancy: layer.occupancy };
};
