// Which sprite each piece of the brook uses, from what is round it: a brook tile by the two sides
// the water runs to (and whether it crosses a beach), where it runs into the lake by the side it
// comes from, the spring by the side the brook leaves, the footbridge by the way its deck runs
// (across the brook). Pure.
import { isInBounds, toIndex } from '@/shared/engine/grid';
import {
  brookInletKey,
  brookKey,
  brookSpringKey,
  footbridgeKey,
  BROOK_SHAPES,
  type BrookShape,
  type Side,
} from '../assets/paintStream';
import type { ObjectKind } from '../core/world/objects';
import { TileId } from '../core/world/tiles';
import { NO_OBJECT, type World, type WorldObject } from '../core/world/world';

export type BrookLayout = Pick<World, 'width' | 'height' | 'objects' | 'occupancy'> &
  Partial<Pick<World, 'terrain'>>;

/** What the water runs on to: more brook, the lake, the spring, under the bridge. */
const BROOK_PIECES: ReadonlySet<ObjectKind> = new Set([
  'brook',
  'brook_inlet',
  'brook_spring',
  'footbridge',
]);

const SIDES: readonly (readonly [Side, number, number])[] = [
  ['n', 0, -1],
  ['e', 1, 0],
  ['s', 0, 1],
  ['w', -1, 0],
];

export function isBrookPiece(kind: ObjectKind): boolean {
  return BROOK_PIECES.has(kind);
}

function pieceAt(world: BrookLayout, x: number, y: number): boolean {
  if (!isInBounds(world, x, y)) return false;
  const id = world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT;
  const kind = id === NO_OBJECT ? undefined : world.objects[id]?.kind;
  return kind !== undefined && BROOK_PIECES.has(kind);
}

/** The sides of (x, y) with brook beside them, in the order n, e, s, w. */
function brookSides(world: BrookLayout, x: number, y: number): Side[] {
  return SIDES.filter(([, dx, dy]) => pieceAt(world, x + dx, y + dy)).map(([side]) => side);
}

/** The brook's sprite (without its variant) for a brook piece; null for anything else. */
export function brookSpriteBase(world: BrookLayout, object: WorldObject): string | null {
  const { x, y } = object;
  switch (object.kind) {
    case 'brook': {
      const sides = brookSides(world, x, y).join('');
      const shape = (BROOK_SHAPES as readonly string[]).includes(sides)
        ? (sides as BrookShape)
        : sides.includes('e') || sides.includes('w')
          ? 'ew'
          : 'ns';
      const sand = world.terrain?.[toIndex(world, x, y)] === TileId.Sand;
      return brookKey(shape, sand ? 'sand' : 'grass');
    }
    case 'brook_inlet':
      return brookInletKey(brookSides(world, x, y)[0] ?? 'n');
    case 'brook_spring':
      return brookSpringKey(pieceAt(world, x + 2, y) ? 'e' : 'w');
    case 'footbridge':
      return footbridgeKey(pieceAt(world, x - 1, y) || pieceAt(world, x + 1, y) ? 'ns' : 'ew');
    default:
      return null;
  }
}
