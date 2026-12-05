import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { generateValidWorld } from '../core/generation/testUtils';
import { festivalStrings } from './festivalStrings';

const TILE = ISLAND_CONFIG.map.tileSizePx;

describe('the festival strings', () => {
  it.each([46, 1, 7, ISLAND_CONFIG.generation.authoringSeed])(
    'hang between lamp posts by the plaza, lanterns and flags in turn (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const { dots, hangings } = festivalStrings(world, TILE, 5);
      expect(dots.length).toBeGreaterThan(0);
      expect(hangings.some((h) => h.kind === 'lantern')).toBe(true);
      expect(hangings.some((h) => h.kind === 'flag')).toBe(true);
      const well = world.objects.find((o) => o.kind === 'well');
      if (!well) throw new Error('no well');
      for (const dot of dots) {
        expect(Math.abs(dot.x / TILE - well.x)).toBeLessThan(16);
        expect(Math.abs(dot.y / TILE - well.y)).toBeLessThan(16);
      }
    },
  );
});
