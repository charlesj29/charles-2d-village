import { describe, expect, it } from 'vitest';
import { getPixel } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { ROOF_RAMPS, roofSnowKey } from './paintRoofSnow';

const sprites = new Map(paintIslandSprites().map((s) => [s.key, s]));

describe('snow on the roofs', () => {
  it.each(Object.keys(ROOF_RAMPS))('%s: snow on its roof, none on its walls or door', (key) => {
    const building = sprites.get(key)?.frames[0];
    const snow = sprites.get(roofSnowKey(key))?.frames[0];
    if (!building || !snow) throw new Error(`missing ${key}`);
    expect([snow.width, snow.height]).toEqual([building.width, building.height]);
    let covered = 0;
    for (let y = 0; y < snow.height; y++) {
      for (let x = 0; x < snow.width; x++) {
        if (getPixel(snow, x, y)[3] === 0) continue;
        covered++;
        // Only ever over the building itself...
        expect(getPixel(building, x, y)[3]).toBeGreaterThan(0);
        // ...and never down where the walls and the door are.
        expect(y).toBeLessThan(snow.height * 0.8);
      }
    }
    expect(covered).toBeGreaterThan(50);
  });
});
