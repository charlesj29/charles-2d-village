import { describe, expect, it } from 'vitest';
import { PALETTE } from './palette';
import { seasonColour } from './seasonColours';

const [r, g, b] = PALETTE.grass.base;
const GRASS = (r << 16) | (g << 8) | b;

describe('the seasons on rocky ledges', () => {
  it.each(['autumn', 'winter'] as const)('turn the grass on top along the whole ledge: %s', (s) => {
    const lawn = seasonColour(s, 'tile_grass.0', GRASS);
    expect(lawn).not.toBeNull();
    for (const key of ['tile_cliff.0', 'tile_cliff_gc.0', 'tile_cliff_cs.1']) {
      expect(seasonColour(s, key, GRASS), key).toBe(lawn);
    }
  });
});
