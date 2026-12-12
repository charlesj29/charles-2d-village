// The way into the village, for what stands along it (the flower arch, the blossom lane): the paths
// near its entrance, nearest first. Pure.
import {
  CARDINAL_DIRECTIONS,
  forEachNeighbor,
  isInBounds,
  toIndex,
  type TilePoint,
} from '@/shared/engine/grid';
import { findPath } from '@/shared/engine/pathfinding';
import { computeBlockedMask } from '../world/collision';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type WorldObject } from '../world/world';
import type { GenerationContext } from './context';
import { clearsForGlade, isBrookPart } from './quietSpots';

/** Off the path costs this much more: the way keeps to the paths, but for the odd step. */
const OFF_PATH_COST = 8;

/** The walk between two tiles, along the paths, both ends included. */
function walk(context: GenerationContext, from: TilePoint, to: TilePoint): TilePoint[] {
  const { size, terrain, objects } = context;
  const blocked = computeBlockedMask(size, terrain, objects);
  const route = findPath(
    size,
    toIndex(size, from.x, from.y),
    toIndex(size, to.x, to.y),
    (i) => (blocked[i] ? Infinity : terrain[i] === TileId.Path ? 1 : OFF_PATH_COST),
    1,
  );
  return (route ?? []).map((i) => ({ x: i % size.width, y: Math.floor(i / size.width) }));
}

/** The walk from the cottage's door to the village's entrance, the entrance first. */
export function wayFromCottage(context: GenerationContext): TilePoint[] {
  const { cabin, village } = context;
  return cabin && village ? walk(context, village.gate, getDoorFrontTile(cabin)) : [];
}

/** On from the village's entrance to the well, the entrance first. */
export function wayToWell(context: GenerationContext): TilePoint[] {
  const well = context.objects.find((o) => o.kind === 'well');
  if (!context.village || !well) return [];
  const below = { x: well.x, y: well.y + OBJECT_REGISTRY.well.footprint.height };
  return walk(context, context.village.gate, below);
}

/** Every path tile within `steps` of the village's entrance, walking the paths, nearest first. */
export function pathsNearGate(context: GenerationContext, steps: number): TilePoint[] {
  const { size, terrain, village } = context;
  if (!village) return [];
  const start = toIndex(size, village.gate.x, village.gate.y);
  const distance = new Map([[start, 0]]);
  for (const current of distance.keys()) {
    const next = (distance.get(current) ?? 0) + 1;
    if (next > steps) continue;
    forEachNeighbor(size, current, CARDINAL_DIRECTIONS, (n) => {
      if (!distance.has(n) && terrain[n] === TileId.Path) distance.set(n, next);
    });
  }
  return [...distance.keys()].map((i) => ({ x: i % size.width, y: Math.floor(i / size.width) }));
}

export function objectAt(context: GenerationContext, x: number, y: number): WorldObject | null {
  if (!isInBounds(context.size, x, y)) return null;
  const id = context.occupancy[toIndex(context.size, x, y)] ?? NO_OBJECT;
  return id === NO_OBJECT ? null : (context.objects[id] ?? null);
}

/** Nothing there, or only nature, which may be cleared (the brook stays). */
export function canClear(context: GenerationContext, x: number, y: number): boolean {
  const object = objectAt(context, x, y);
  return !object || (clearsForGlade(object) && !isBrookPart(object));
}

export const isPathAt = (context: GenerationContext, x: number, y: number): boolean =>
  isInBounds(context.size, x, y) && context.terrain[toIndex(context.size, x, y)] === TileId.Path;

export const isGrassAt = (context: GenerationContext, x: number, y: number): boolean =>
  isInBounds(context.size, x, y) && context.terrain[toIndex(context.size, x, y)] === TileId.Grass;

/** True if a thing's footprint reaches into the tiles left..right, top..bottom. */
export function reachesInto(
  object: WorldObject,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  const { footprint } = OBJECT_REGISTRY[object.kind];
  return (
    object.x <= right &&
    object.x + footprint.width > left &&
    object.y <= bottom &&
    object.y + footprint.height > top
  );
}
