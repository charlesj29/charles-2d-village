import { describe, expect, it } from 'vitest';
import type { Rgba } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { seasonColour } from './seasonColours';

const packed = ([r, g, b]: Rgba): number => (r << 16) | (g << 8) | b;
const GRASS = packed(PALETTE.grass.base);

describe('the seasons on rocky ledges', () => {
  it.each(['autumn', 'winter'] as const)('turn the grass on top along the whole ledge: %s', (s) => {
    const lawn = seasonColour(s, 'tile_grass.0', GRASS);
    expect(lawn).not.toBeNull();
    for (const key of ['tile_cliff.0', 'tile_cliff_gc.0', 'tile_cliff_cs.1']) {
      expect(seasonColour(s, key, GRASS), key).toBe(lawn);
    }
  });
});

describe('the lake in winter', () => {
  it("has a bank of the beach's own winter sand (the shader draws one, the atlas the other)", () => {
    const beach = seasonColour('winter', 'tile_sand.0', packed(PALETTE.sand.base)) ?? 0;
    for (const shift of [16, 8, 0]) {
      const difference = ((beach >> shift) & 255) - ((packed(PALETTE.sandFrosted) >> shift) & 255);
      expect(Math.abs(difference)).toBeLessThanOrEqual(1);
    }
  });

  it('is darker further out, thawed and frozen', () => {
    for (const tones of [PALETTE.lakeDepths, PALETTE.lakeIce]) {
      const light = tones.map(([r, g, b]) => r + g + b);
      expect(light).toEqual([...light].sort((a, b) => b - a));
    }
  });

  it('lets no leaves stay green on the fallen branches', () => {
    const leaf = packed(PALETTE.leafy.light);
    expect(seasonColour('winter', 'branch.0', leaf)).not.toBeNull();
    expect(seasonColour('autumn', 'branch.0', leaf)).not.toBeNull();
  });
});
