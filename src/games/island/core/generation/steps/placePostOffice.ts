import { placeBuilding, type Margin } from '../buildingSite';
import type { GenerationStep } from '../context';

/**
 * A clear walkway round it: one tile on every side, two behind (its roof rises over them) and
 * three in front (trees there would stand before its door). It may lie on sand or a path, or
 * reach to the village: only nature outside ever makes way.
 */
export const POST_OFFICE_MARGIN: Margin = { left: 1, right: 1, top: 2, bottom: 3 };

/**
 * The post office, just outside the village: on grass, its door within reach, a
 * clear walkway round it, away from the cottage and the workspace (see buildingSite.ts).
 * Comes after everything but the lumberjack's cabin and the spawn, so nothing else moves.
 */
export const placePostOffice: GenerationStep = (context) => {
  if (!context.village) return context;
  const { postOfficeHomesGapTiles, postOfficeReachTiles } = context.config.village;
  return placeBuilding(context, {
    kind: 'post_office',
    margin: POST_OFFICE_MARGIN,
    homesGapTiles: postOfficeHomesGapTiles,
    reachTiles: postOfficeReachTiles,
    stepName: 'placePostOffice',
  });
};
