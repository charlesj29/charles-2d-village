// Which sprite the brook's standing parts use, from what is round them: the spring by the side the brook
// leaves, the footbridge by the way its deck runs (across the brook). The water itself is one picture
// (`Brook.tsx`). Pure.
import { isInBounds, toIndex } from '@/shared/engine/grid';
import { brookSpringKey, footbridgeKey } from '../assets/paintStream';
import type { ObjectKind } from '../core/world/objects';
import { NO_OBJECT, type World, type WorldObject } from '../core/world/world';

export type BrookLayout = Pick<World, 'width' | 'height' | 'objects' | 'occupancy'>;

/** What the water runs on to: more brook, the lake, the spring, under the bridge. */
const BROOK_PIECES: ReadonlySet<ObjectKind> = new Set([
  'brook',
  'brook_inlet',
  'brook_spring',
  'footbridge',
]);

function pieceAt(world: BrookLayout, x: number, y: number): boolean {
  if (!isInBounds(world, x, y)) return false;
  const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
  const kind = id === NO_OBJECT ? undefined : world.objects[id]?.kind;
  return kind !== undefined && BROOK_PIECES.has(kind);
}

/** The brook's sprite for its spring or its footbridge; null for anything else. */
export function brookSpriteBase(world: BrookLayout, object: WorldObject): string | null {
  const { x, y } = object;
  switch (object.kind) {
    case 'brook_spring':
      return brookSpringKey(pieceAt(world, x + 2, y) ? 'e' : 'w');
    case 'footbridge':
      return footbridgeKey(pieceAt(world, x - 1, y) || pieceAt(world, x + 1, y) ? 'ns' : 'ew');
    default:
      return null;
  }
}
