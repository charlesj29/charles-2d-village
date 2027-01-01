// Where each plant of the forest floor stands: mostly ferns, flowers near the edge of the forest and
// mushrooms further in. Pure.
import { hashCoords } from '@/shared/engine/random';
import {
  WOODLAND_SPRITE,
  WOODLAND_VARIANTS,
  woodlandKey,
  type WoodlandPlant,
} from '../assets/paintWoodland';
import type { Season } from '../core/systems/seasons';
import type { WoodlandSettings, WoodlandTile } from '../core/systems/woodland';
import { plantBatches, type PlantBatch, type PlantSpot } from './plantBatches';

const PLACE_SEED = 0x6c35;
const KIND_SEED = 0x2e9b;
/** Clear of the tile's sides and its top (px), so nothing hangs far over a neighbour. */
const SIDE_PX = 5;
const TOP_PX = 7;

export function woodlandSpots(
  floor: readonly WoodlandTile[],
  settings: WoodlandSettings,
  tileSizePx: number,
): PlantSpot<WoodlandPlant>[] {
  return floor.map(({ x, y, depth }) => {
    const place = hashCoords(x, y, PLACE_SEED);
    const kind = hashCoords(x, y, KIND_SEED);
    const roll = kind % 100;
    const { flowers, mushrooms } = settings.outOf100;
    // (Out of 100: fewer flowers and more mushrooms the deeper in.)
    const blooms = flowers.edge + (flowers.deep - flowers.edge) * depth;
    const caps = mushrooms.edge + (mushrooms.deep - mushrooms.edge) * depth;
    return {
      x: x * tileSizePx + SIDE_PX + (place % (tileSizePx - SIDE_PX * 2 + 1)),
      y: y * tileSizePx + TOP_PX + ((place >>> 8) % (tileSizePx - TOP_PX)),
      plant: roll < blooms ? 'flower' : roll < blooms + caps ? 'mushroom' : 'fern',
      variant: (kind >>> 8) % WOODLAND_VARIANTS,
      turnsAt: ((place >>> 16) % 1000) / 1000,
    };
  });
}

/** One batch per sprite, for every season. */
export function woodlandBatches(
  spots: readonly PlantSpot<WoodlandPlant>[],
  seasons: readonly Season[],
): PlantBatch[] {
  return plantBatches(spots, seasons, WOODLAND_SPRITE.height, woodlandKey);
}
