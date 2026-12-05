import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY } from '../../world/objects';
import { NO_OBJECT } from '../../world/world';
import { placeBuilding, type Margin } from '../buildingSite';
import type { GenerationContext, GenerationStep } from '../context';

/** One tile on every side, two behind (under the roof), three in front for his yard. */
export const WOODCUTTER_MARGIN: Margin = { left: 1, right: 1, top: 2, bottom: 3 };
/**
 * His yard, from the cabin's top-left: the chopping block in front of its left end (he chops
 * standing to its right), a stump to sit on in front of the woodshed (he sits facing out).
 */
export const WOODCUTTER_YARD = [
  { kind: 'chopping_block', x: 0, y: 4 },
  { kind: 'stump_seat', x: 5, y: 4 },
] as const;
/** How far round the site (tiles) trees count towards a forest. */
const FOREST_REACH = 5;
/** Each tree round it counts like this many tiles nearer the village. */
const TREE_WORTH = 0.5;

/** Trees standing round the site, from a running count of trees over the map. */
function forestAround(context: GenerationContext): (house: TilePoint) => number {
  const { size, occupancy, objects } = context;
  const w = size.width + 1;
  // Trees in the rectangle from (0, 0) up to (x, y), exclusive: a summed-area table.
  const sums = new Int32Array(w * (size.height + 1));
  for (let y = 0; y < size.height; y++) {
    for (let x = 0; x < size.width; x++) {
      const id = occupancy[toIndex(size, x, y)] ?? NO_OBJECT;
      const kind = id === NO_OBJECT ? undefined : objects[id]?.kind;
      const tree = kind !== undefined && kind.startsWith('tree_') ? 1 : 0;
      sums[(y + 1) * w + x + 1] =
        tree + (sums[y * w + x + 1] ?? 0) + (sums[(y + 1) * w + x] ?? 0) - (sums[y * w + x] ?? 0);
    }
  }
  const count = (x0: number, y0: number, x1: number, y1: number): number => {
    const left = Math.max(0, x0);
    const top = Math.max(0, y0);
    const right = Math.min(size.width, x1);
    const bottom = Math.min(size.height, y1);
    if (right <= left || bottom <= top) return 0;
    return (
      (sums[bottom * w + right] ?? 0) -
      (sums[top * w + right] ?? 0) -
      (sums[bottom * w + left] ?? 0) +
      (sums[top * w + left] ?? 0)
    );
  };
  const { footprint } = OBJECT_REGISTRY.woodcutter_cabin;
  const m = WOODCUTTER_MARGIN;
  return (house) => {
    const x0 = house.x - m.left;
    const y0 = house.y - m.top;
    const x1 = house.x + footprint.width + m.right;
    const y1 = house.y + footprint.height + m.bottom;
    const around = count(
      x0 - FOREST_REACH,
      y0 - FOREST_REACH,
      x1 + FOREST_REACH,
      y1 + FOREST_REACH,
    );
    return around - count(x0, y0, x1, y1);
  };
}

/**
 * The lumberjack's cabin, outside the village at the edge of a forest: the more trees round it, the
 * better, within reach of the village (see buildingSite.ts), with his chopping block and a stump in
 * front. Comes after the post office, so nothing else moves.
 */
export const placeWoodcutter: GenerationStep = (context) => {
  if (!context.village) return context;
  const { woodcutterHomesGapTiles, woodcutterReachTiles } = context.config.village;
  const trees = forestAround(context);
  return placeBuilding(context, {
    kind: 'woodcutter_cabin',
    margin: WOODCUTTER_MARGIN,
    homesGapTiles: woodcutterHomesGapTiles,
    reachTiles: woodcutterReachTiles,
    yard: WOODCUTTER_YARD,
    extraScore: (house) => -TREE_WORTH * trees(house),
    stepName: 'placeWoodcutter',
  });
};
