// The village square: the paving round the well, a rounded patch of the paths' tiles laid with cobbles.
// The map has no tile of its own for it; where it lies follows from the well and the string lights over
// it, so an island saved long ago has one too. Pure.
import { isInBounds, toIndex, type GridSize, type TilePoint } from '@/shared/engine/grid';
import { TileId } from './tiles';
import type { WorldObject } from './world';

/** The paving's shape: how many tiles it reaches either side of the middle, row by row. */
const REACH_BY_ROW: readonly (readonly [dy: number, reach: number])[] = [
  [-2, 3],
  [-1, 4],
  [0, 4],
  [1, 4],
  [2, 3],
];

interface Ground extends GridSize {
  readonly terrain: Uint8Array;
  readonly objects: readonly WorldObject[];
}

export interface VillageSquare {
  readonly middle: TilePoint;
  /** The well's left tile: the rings of cobbles run round it. */
  readonly well: TilePoint;
}

/** The square's middle, or null where the village only had room for a tiny one (no lights over it). */
export function villageSquare(objects: readonly WorldObject[]): VillageSquare | null {
  const well = objects.find((o) => o.kind === 'well');
  const lights = objects.find((o) => o.kind === 'string_lights');
  if (!well || !lights) return null;
  // (The lights hang over the paving's top row, three wide; the well stands under them.)
  const middle = { x: lights.x + 1, y: lights.y + 1 };
  const under = well.y === middle.y && (well.x === middle.x - 1 || well.x === middle.x);
  return under ? { middle, well: { x: well.x, y: well.y } } : null;
}

/** Every tile the square may take up, paved or not. */
export function squareShape({ middle }: VillageSquare): TilePoint[] {
  return REACH_BY_ROW.flatMap(([dy, reach]) =>
    Array.from({ length: reach * 2 + 1 }, (_, i) => ({
      x: middle.x - reach + i,
      y: middle.y + dy,
    })),
  );
}

/** The square's paved tiles, as tile indexes. */
export function squareTiles(ground: Ground): Set<number> {
  const square = villageSquare(ground.objects);
  if (!square) return new Set();
  return new Set(
    squareShape(square)
      .filter(({ x, y }) => isInBounds(ground, x, y))
      .map(({ x, y }) => toIndex(ground, x, y))
      .filter((i) => ground.terrain[i] === TileId.Path),
  );
}
