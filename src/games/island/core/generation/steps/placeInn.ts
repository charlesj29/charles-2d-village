import { INN_DOOR_TILE } from '../../world/innHouse';
import type { WorldObject } from '../../world/world';
import { getDoorFrontTile } from '../../world/world';
import { placeBuilding, type Margin } from '../buildingSite';
import type { GenerationContext, GenerationStep } from '../context';
import { isBrookPart } from '../quietSpots';
import { validateMap } from '../validate';

/** One tile either side, two behind (under its tall roof), three in front (step and bench). */
export const INN_MARGIN: Margin = { left: 1, right: 1, top: 2, bottom: 3 };

/** Each tile from its door to the well costs this much: people drop in from the plaza. */
const WELL_COST = 0.5;

/** Out front, from the inn's top-left: a bench under the big window, a barrel at the corner. */
export const INN_YARD = [
  { kind: 'bench', x: 4, y: 3 },
  { kind: 'barrel', x: 0, y: 3 },
] as const;

/** Trees somebody planted stay (the lane into the village, the orchard), and so does the brook. */
const spares = (object: WorldObject): boolean =>
  object.kind === 'tree_blossom' || object.kind === 'tree_apple' || isBrookPart(object);

/**
 * The inn, at the edge of the village (see buildingSite.ts): on grass, its door within reach,
 * nobody cut off; only wild nature makes way. Comes last (before the spawn), so nothing else moves;
 * only kept if the island stays as valid as it was. Optional: an island with no room for it near
 * the village has none (rainy evenings are then spent at home).
 */
export const placeInn: GenerationStep = (context) => {
  if (!context.village || !context.cabin) return context;
  const { innHomesGapTiles, innReachTiles } = context.config.village;
  const well = context.objects.find((object) => object.kind === 'well');
  const next = placeBuilding(context, {
    kind: 'inn',
    margin: INN_MARGIN,
    homesGapTiles: innHomesGapTiles,
    reachTiles: innReachTiles,
    withinReach: true,
    yard: INN_YARD,
    spares,
    extraScore: (house) =>
      well
        ? WELL_COST *
          Math.max(
            Math.abs(house.x + INN_DOOR_TILE.x - well.x),
            Math.abs(house.y + INN_DOOR_TILE.y - well.y),
          )
        : 0,
    stepName: 'placeInn',
  });
  if (next === context) return context;
  // (Judged as the finished island will be, from the cottage door.)
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  return issues(next).every((code) => before.has(code)) ? next : context;
};
