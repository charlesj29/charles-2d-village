import { distanceField, EIGHT_DIRECTIONS, toIndex, type TilePoint } from '@/shared/engine/grid';
import { OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { getDoorFrontTile } from '../../world/world';
import { placeBuilding, type Margin } from '../buildingSite';
import type { GenerationContext, GenerationStep } from '../context';
import { isBrookPart } from '../quietSpots';
import { validateMap } from '../validate';

/**
 * One tile either side (the sails reach just past the tower), three behind (the tower rises over
 * them; the sail tips may pass in front of what stands behind) and two in front of the door.
 */
export const WINDMILL_MARGIN: Margin = { left: 1, right: 1, top: 3, bottom: 2 };

/** The farmyard: Old Tom's farmhouse, and the hen house and gate of the chicken run beside it. */
export const FARMYARD_KINDS: readonly ObjectKind[] = ['farmhouse', 'chicken_coop', 'fence_gate'];

/** How far (8-way steps) every tile is from the farmyard, or null without a farm. */
export function distanceFromFarm(context: GenerationContext): Int32Array | null {
  if (!context.objects.some((o) => o.kind === 'farmhouse')) return null;
  const { size } = context;
  const own = new Set<number>();
  for (const o of context.objects) {
    if (!FARMYARD_KINDS.includes(o.kind)) continue;
    const { width, height } = OBJECT_REGISTRY[o.kind].footprint;
    for (let dy = 0; dy < height; dy++) {
      for (let dx = 0; dx < width; dx++) own.add(toIndex(size, o.x + dx, o.y + dy));
    }
  }
  return distanceField(size, (i) => own.has(i), EIGHT_DIRECTIONS);
}

/**
 * Old Tom's windmill: a tall landmark by the farm, as close to the farmyard as its walkway
 * allows, on high ground if there is a choice (more wind up there). On grass, its door within
 * reach, nobody cut off (see buildingSite.ts); nature makes way, but not the brook. Comes last
 * (before the spawn), so nothing else moves; only kept if the island stays as valid as it was.
 */
export const placeWindmill: GenerationStep = (context) => {
  const fromFarm = distanceFromFarm(context);
  if (!fromFarm || !context.village || !context.cabin) return context;
  const { homesGapTiles, reachTiles, farmCost, heightWorth } = context.config.windmill;
  const { size, elevation } = context;
  const { footprint } = OBJECT_REGISTRY.windmill;
  const score = (house: TilePoint): number => {
    let nearest = Infinity;
    let height = 0;
    for (let dy = 0; dy < footprint.height; dy++) {
      for (let dx = 0; dx < footprint.width; dx++) {
        const i = toIndex(size, house.x + dx, house.y + dy);
        nearest = Math.min(nearest, fromFarm[i] ?? Infinity);
        height += elevation[i] ?? 0;
      }
    }
    return farmCost * nearest - (heightWorth * height) / (footprint.width * footprint.height);
  };
  const next = placeBuilding(context, {
    kind: 'windmill',
    margin: WINDMILL_MARGIN,
    homesGapTiles,
    reachTiles,
    extraScore: score,
    spares: isBrookPart,
    stepName: 'placeWindmill',
  });
  if (next === context) return context;
  // (Judged as the finished island will be, from the cottage door.)
  const spawn = getDoorFrontTile(context.cabin);
  const issues = (island: GenerationContext): string[] =>
    validateMap({ ...island, spawn }, island.config.validation).map((found) => found.code);
  const before = new Set(issues(context));
  return issues(next).every((code) => before.has(code)) ? next : context;
};
