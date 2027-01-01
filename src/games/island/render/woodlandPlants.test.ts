import { describe, expect, it } from 'vitest';
import { paintWoodlandSprites, WOODLAND_SPRITE } from '../assets/paintWoodland';
import { ISLAND_CONFIG } from '../core/config';
import { SEASONS } from '../core/systems/seasons';
import { woodlandBatches, woodlandSpots } from './woodlandPlants';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const SETTINGS = ISLAND_CONFIG.woodland;
const at = (depth: number) =>
  woodlandSpots(
    Array.from({ length: 900 }, (_, i) => ({ x: i % 30, y: Math.floor(i / 30), depth })),
    SETTINGS,
    TILE,
  );
const share = (depth: number, plant: string): number => {
  const spots = at(depth);
  return (spots.filter((spot) => spot.plant === plant).length / spots.length) * 100;
};

describe('the forest floor', () => {
  it('keeps every plant on its own tile', () => {
    at(1).forEach(({ x, y }, i) => {
      expect(Math.floor(x / TILE)).toBe(i % 30);
      expect(Math.floor(y / TILE)).toBe(Math.floor(i / 30));
    });
  });

  it('has more flowers at its edge and more mushrooms deep inside', () => {
    expect(share(0, 'flower')).toBeGreaterThan(share(1, 'flower') + 10);
    expect(share(1, 'mushroom')).toBeGreaterThan(share(0, 'mushroom') + 10);
    expect(share(0.5, 'fern')).toBeGreaterThan(40);
  });

  it('has a painted plant for every batch, in every season', () => {
    const sprites = new Map(paintWoodlandSprites().map(({ key, frames }) => [key, frames[0]]));
    const batches = woodlandBatches(at(0.5), SEASONS);
    for (const { key } of batches) {
      expect(sprites.get(key)?.width, key).toBe(WOODLAND_SPRITE.width);
      expect(sprites.get(key)?.height, key).toBe(WOODLAND_SPRITE.height);
    }
    for (const season of SEASONS) {
      const own = batches.filter((batch) => batch.season === season);
      expect(own.reduce((sum, { instances }) => sum + instances.length, 0)).toBe(900);
    }
  });
});
