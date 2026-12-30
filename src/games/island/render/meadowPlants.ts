// Where each plant of the meadows stands, and which season's are out. Every plant keeps its place
// all year; as one season gives way to the next they turn one at a time (`turnsAt`), so a drift
// fades from lavender into golden grass instead of changing overnight. Pure.
import { hashCoords } from '@/shared/engine/random';
import { MEADOW_SPRITE, MEADOW_VARIANTS, meadowKey, type MeadowPlant } from '../assets/paintMeadow';
import type { MeadowSettings, MeadowTile } from '../core/systems/meadows';
import type { Season, SeasonNow } from '../core/systems/seasons';
import type { SpriteInstance } from './objectSprites';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

export interface MeadowSpot {
  /** Its foot, in map pixels. */
  readonly x: number;
  readonly y: number;
  readonly plant: MeadowPlant;
  readonly variant: number;
  /** 0..1: how far the next season must have come in for this one to turn. */
  readonly turnsAt: number;
}

const PLACE_SEED = 0x91f3;
const KIND_SEED = 0x4b07;
/** Clear of the drift's outer sides and top (px), so nothing hangs over the path next to it. */
const SIDE_PX = MEADOW_SPRITE.width / 2;
const TOP_PX = 7;
/** Out of 100, at the edge of a drift and deep inside: the plants that are grass, then its second flower. */
const GRASS = { edge: 60, lush: 24 } as const;
const SECOND = 22;
/** One drift in this many has its two flowers the other way round. */
const SWAPPED_EVERY = 3;
const between = (from: number, to: number, t: number): number => from + (to - from) * t;

export function meadowSpots(
  tiles: readonly MeadowTile[],
  settings: MeadowSettings,
  tileSizePx: number,
): MeadowSpot[] {
  const id = (x: number, y: number): string => `${String(x)},${String(y)}`;
  const meadow = new Set(tiles.map(({ x, y }) => id(x, y)));
  return tiles.flatMap(({ x, y, lush, drift }) => {
    // Inside a drift they stand anywhere, over the tiles' edges too, so no rows show.
    const left = meadow.has(id(x - 1, y)) ? 0 : SIDE_PX;
    const right = tileSizePx - (meadow.has(id(x + 1, y)) ? 1 : SIDE_PX);
    const top = meadow.has(id(x, y - 1)) ? 1 : TOP_PX;
    const count = Math.round(between(settings.perTile.edge, settings.perTile.lush, lush));
    return Array.from({ length: count }, (_, i) => {
      const place = hashCoords(x * 8 + i, y, PLACE_SEED);
      const kind = hashCoords(x * 8 + i, y, KIND_SEED);
      // Each has a strip of the tile to itself, top to bottom.
      const strip = (tileSizePx - top) / count;
      const roll = kind % 100;
      const grass = between(GRASS.edge, GRASS.lush, lush);
      const swapped = drift % SWAPPED_EVERY === SWAPPED_EVERY - 1;
      const flower = roll >= grass + SECOND !== swapped ? 'main' : 'second';
      return {
        x: x * tileSizePx + left + (place % (right - left + 1)),
        y: y * tileSizePx + top + Math.floor(strip * (i + ((place >>> 8) % 100) / 100)),
        plant: roll < grass ? 'grass' : flower,
        variant: (kind >>> 8) % MEADOW_VARIANTS,
        turnsAt: ((place >>> 16) % 1000) / 1000,
      };
    });
  });
}

export interface MeadowBatch {
  readonly key: string;
  readonly season: Season;
  readonly instances: readonly SpriteInstance[];
  /** Per instance, as its spot's. */
  readonly turnsAt: Float32Array;
}

/** One batch per sprite, for every season. */
export function meadowBatches(
  spots: readonly MeadowSpot[],
  seasons: readonly Season[],
): MeadowBatch[] {
  const groups = new Map<string, MeadowSpot[]>();
  for (const spot of spots) {
    const group = `${spot.plant}.${String(spot.variant)}`;
    groups.set(group, [...(groups.get(group) ?? []), spot]);
  }
  return seasons.flatMap((season) =>
    [...groups.values()].flatMap((group) => {
      const [first] = group;
      if (!first) return [];
      return {
        key: meadowKey(season, first.plant, first.variant),
        season,
        instances: group.map(({ x, y }) => ({
          x,
          y: worldYFromMapPx(y) + MEADOW_SPRITE.height / 2,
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
