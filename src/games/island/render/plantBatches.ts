// Small plants on the ground that change with the seasons (the meadows', the forest floor's). Every plant
// keeps its place all year; as one season gives way to the next they turn one at a time (`turnsAt`), so
// a drift fades from lavender into golden grass instead of changing overnight. Pure.
import type { Season, SeasonNow } from '../core/systems/seasons';
import type { SpriteInstance } from './objectSprites';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

export interface PlantSpot<Plant extends string = string> {
  /** Its foot, in map pixels. */
  readonly x: number;
  readonly y: number;
  readonly plant: Plant;
  readonly variant: number;
  /** 0..1: how far the next season must have come in for this one to turn. */
  readonly turnsAt: number;
}

export interface PlantBatch {
  readonly key: string;
  readonly season: Season;
  readonly instances: readonly SpriteInstance[];
  /** Per instance, as its spot's. */
  readonly turnsAt: Float32Array;
}

/** One batch per sprite, for every season. */
export function plantBatches<Plant extends string>(
  spots: readonly PlantSpot<Plant>[],
  seasons: readonly Season[],
  spriteHeight: number,
  keyOf: (season: Season, plant: Plant, variant: number) => string,
): PlantBatch[] {
  const groups = new Map<string, PlantSpot<Plant>[]>();
  for (const spot of spots) {
    const name = `${spot.plant}.${String(spot.variant)}`;
    const group = groups.get(name);
    if (group) group.push(spot);
    else groups.set(name, [spot]);
  }
  return seasons.flatMap((season) =>
    [...groups.values()].flatMap((group) => {
      const [first] = group;
      if (!first) return [];
      return {
        key: keyOf(season, first.plant, first.variant),
        season,
        instances: group.map(({ x, y }) => ({
          x,
          y: worldYFromMapPx(y) + spriteHeight / 2,
          z: standingSpriteZ(y),
        })),
        turnsAt: Float32Array.from(group, (spot) => spot.turnsAt),
      };
    }),
  );
}

/** Which of a season's plants are out now: those that turn from the first number up to the second. */
export function plantsOut(season: Season, now: SeasonNow): readonly [from: number, to: number] {
  // (Past 1, so the last has turned too.)
  const turned = now.blend >= 1 ? 2 : now.blend;
  if (season === now.season) return [turned, 2];
  return season === now.next ? [0, turned] : [0, 0];
}
