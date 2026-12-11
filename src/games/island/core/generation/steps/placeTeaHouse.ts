import { getDoorFrontTile } from '../../world/world';
import { placeBuilding, type Margin } from '../buildingSite';
import type { GenerationContext, GenerationStep } from '../context';
import { isBrookPart } from '../quietSpots';
import { validateMap } from '../validate';

/**
 * Two tiles either side (the terrace reaches one tile past the walls), two behind (under the roof)
 * and three in front: the step, the terrace, and a walk in front of it to sit down from.
 */
export const TEA_HOUSE_MARGIN: Margin = { left: 2, right: 2, top: 2, bottom: 3 };

/**
 * The terrace, from the house's top-left: a table with a stool either side (facing it), left and
 * right of the way to the door, one row out from the step.
 */
export const TEA_HOUSE_TERRACE = [
  { kind: 'tea_stool_right', x: -1, y: 4 },
  { kind: 'tea_table', x: 0, y: 4 },
  { kind: 'tea_stool_left', x: 1, y: 4 },
  { kind: 'tea_stool_right', x: 3, y: 4 },
  { kind: 'tea_table', x: 4, y: 4 },
  { kind: 'tea_stool_left', x: 5, y: 4 },
] as const;

/**
 * The tea house, at the edge of the village with its terrace out front (see buildingSite.ts):
 * on grass, its door within reach, nobody cut off; nature makes way, but not the brook. Comes last
 * (before the spawn), so nothing else moves; only kept if the island stays as valid as it was.
 * Optional: an island with no room for it near the village has afternoon tea on a neighbour's
 * doorstep instead.
 */
export const placeTeaHouse: GenerationStep = (context) => {
  if (!context.village || !context.cabin) return context;
  const { teaHouseHomesGapTiles, teaHouseReachTiles } = context.config.village;
  const next = placeBuilding(context, {
    kind: 'tea_house',
    margin: TEA_HOUSE_MARGIN,
    homesGapTiles: teaHouseHomesGapTiles,
    reachTiles: teaHouseReachTiles,
    withinReach: true,
    yard: TEA_HOUSE_TERRACE,
    spares: isBrookPart,
    stepName: 'placeTeaHouse',
  });
  if (next === context) return context;
  // (Judged as the finished island will be, from the cottage door.)
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  return issues(next).every((code) => before.has(code)) ? next : context;
};
