import { describe, expect, it } from 'vitest';
import { getPixel } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { EAVE_LIGHT_BUILDINGS, EAVE_LIGHTS_FRAME_COUNT, eaveLightsKey } from './paintEaveLights';
import { ROOF_RAMPS, roofPixels } from './paintRoofSnow';

const sprites = new Map(paintIslandSprites().map((s) => [s.key, s]));

describe('the eave lights', () => {
  it.each(EAVE_LIGHT_BUILDINGS)('hang under the roof of %s, on the building itself', (key) => {
    const building = sprites.get(key)?.frames[0];
    const lights = sprites.get(eaveLightsKey(key));
    const ramps = ROOF_RAMPS[key];
    expect(building && lights && ramps).toBeTruthy();
    if (!building || !lights || !ramps) return;
    expect(lights.frames).toHaveLength(EAVE_LIGHTS_FRAME_COUNT);
    const roof = roofPixels(building, ramps);
    for (const frame of lights.frames) {
      expect([frame.width, frame.height]).toEqual([building.width, building.height]);
      let bulbs = 0;
      for (let y = 0; y < frame.height; y++) {
        for (let x = 0; x < frame.width; x++) {
          if (getPixel(frame, x, y)[3] === 0) continue;
          bulbs++;
          // Never over the roof (the snow lies there), never out in the air.
          expect(roof.has(y * frame.width + x), `${key} ${x},${y}`).toBe(false);
          expect(getPixel(building, x, y)[3], `${key} ${x},${y}`).toBeGreaterThan(0);
          // Right under the roof.
          expect(roof.has((y - 1) * frame.width + x), `${key} ${x},${y}`).toBe(true);
        }
      }
      // Enough to read as a string of lights.
      expect(bulbs, key).toBeGreaterThanOrEqual(6);
    }
  });

  it('twinkle: the colours move along between the frames', () => {
    const lights = sprites.get(eaveLightsKey('house_stone'));
    const [a, b] = lights?.frames ?? [];
    expect(a && b).toBeTruthy();
    if (a && b) expect([...a.data]).not.toEqual([...b.data]);
  });

  it('go only on homes (and the flower arch, which paints its own)', () => {
    const lit = [...sprites.keys()].filter(
      (k) => k.endsWith('_eave_lights') && !k.startsWith('arch_'),
    );
    expect(lit.sort()).toEqual(EAVE_LIGHT_BUILDINGS.map(eaveLightsKey).sort());
  });
});
