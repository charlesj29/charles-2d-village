import { toIndex } from '@/shared/engine/grid';
import type { ObjectKind } from '../../world/objects';
import { isWalkableTile, TileId } from '../../world/tiles';
import type { GenerationStep } from '../context';
import { addObject, objectLayerWithout } from '../objectLayer';
import { isClear, reachedFromCabin, staysConnected } from '../quietSpots';

/**
 * Where a seventh place at the campfire can go (tiles from the fire ring's top-left; see
 * placeCampfire.ts), best first: below the fire, facing it; else beside a stool, facing in.
 */
const PLACES: readonly { readonly kind: ObjectKind; readonly x: number; readonly y: number }[] = [
  { kind: 'stump_seat_up', x: 0, y: 2 },
  { kind: 'stump_seat_up', x: 1, y: 2 },
  { kind: 'stump_seat_right', x: -2, y: 1 },
  { kind: 'stump_seat_left', x: 3, y: 1 },
];

/**
 * The lumberjack's own stump by the campfire (the neighbours' come after it: see addCampfireSeats.ts).
 * It goes in the walkway round the fire, where the way past and the tile in front of it (where
 * the sitter stands before sitting down) stay open. Nothing else moves.
 */
export const placeCampfireStump: GenerationStep = (context) => {
  const fire = context.objects.find((o) => o.kind === 'campfire');
  if (!fire) return context;
  const { size, terrain } = context;
  const reached = reachedFromCabin(context);
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < size.width && y < size.height;
  const open = (x: number, y: number): boolean => {
    if (!inside(x, y)) return false;
    const i = toIndex(size, x, y);
    const tile = terrain[i] ?? 0;
    return isWalkableTile(tile) && tile !== TileId.Dock && isClear(context, i);
  };
  const place = PLACES.map((p) => ({ ...p, x: fire.x + p.x, y: fire.y + p.y })).find(
    (p) =>
      open(p.x, p.y) &&
      open(p.x, p.y + 1) &&
      reached[toIndex(size, p.x, p.y + 1)] === 1 &&
      staysConnected(context, reached, new Set([toIndex(size, p.x, p.y)])),
  );
  if (!place) return context;
  const layer = objectLayerWithout(context, (o) => o.x === place.x && o.y === place.y);
  addObject(layer, place.kind, place.x, place.y);
  return { ...context, objects: layer.objects, occupancy: layer.occupancy };
};
