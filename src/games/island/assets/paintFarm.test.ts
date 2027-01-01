import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import {
  WINDMILL_HUB_AT,
  WINDMILL_SAIL_REACH,
  WINDMILL_SAILS_SIZE,
  WINDMILL_SPRITE,
} from '../core/world/windmill';
import { paintIslandSprites } from './islandSprites';
import { ROOF_RAMPS, roofPixels, roofSnowKey } from './paintRoofSnow';
import { WINDMILL_SAIL_KEYS } from './paintWindmillSails';
import { PALETTE } from './palette';

const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));
const sprite = (key: string): PixelCanvas => {
  const found = sources.get(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
const solidPixels = (canvas: PixelCanvas): (readonly [number, number])[] => {
  const solid: (readonly [number, number])[] = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) if (isOpaqueAt(canvas, x, y)) solid.push([x, y]);
  }
  return solid;
};

describe('the farm', () => {
  // Their places on the map, the animals under the roof and the hay in the rack depend on these.
  it.each([
    ['field_shelter', 48, 34],
    ['shelter_floor', 52, 16],
    ['shelter_front', 56, 50],
    ['fresh_hay', 38, 10],
    ['pasture_trough', 32, 16],
    ['chicken_coop', 32, 48],
    ['windmill', WINDMILL_SPRITE.width, WINDMILL_SPRITE.height],
    ['feed_trough', 16, 16],
    ['water_dish', 16, 16],
    ['straw_patch', 16, 16],
  ] as const)('keeps %s its size', (key, width, height) => {
    expect([sprite(key).width, sprite(key).height]).toEqual([width, height]);
  });

  it.each(['shelter_front', 'chicken_coop', 'windmill'])(
    'snows over the roof of %s only',
    (key) => {
      const canvas = sprite(key);
      const roof = roofPixels(canvas, ROOF_RAMPS[key] ?? []);
      expect(roof.size).toBeGreaterThan(canvas.width * 5);
      // (Below the middle of the sprite there are walls and posts.)
      const lowest = Math.max(...[...roof.keys()].map((i) => Math.floor(i / canvas.width)));
      expect(lowest).toBeLessThan(canvas.height * 0.6);
      expect(solidPixels(sprite(roofSnowKey(key))).length).toBeGreaterThanOrEqual(roof.size);
    },
  );

  it('leaves room to see the animals between the posts of the shelter', () => {
    const front = sprite('shelter_front');
    for (let y = 30; y < front.height; y++) {
      for (let x = 6; x < front.width - 6; x++) expect(isOpaqueAt(front, x, y)).toBe(false);
    }
  });

  it('keeps window glass in the windmill, to glow at night', () => {
    const mill = sprite('windmill');
    const glass = solidPixels(mill).filter(
      ([x, y]) => getPixel(mill, x, y).join() === PALETTE.cabin.glass.join(),
    );
    expect(glass.length).toBeGreaterThan(10);
  });

  it('turns the sails without clipping them or letting them flicker', () => {
    const middle = WINDMILL_SAILS_SIZE / 2;
    const sizes = WINDMILL_SAIL_KEYS.map((key) => {
      const sails = sprite(key);
      expect([sails.width, sails.height]).toEqual([WINDMILL_SAILS_SIZE, WINDMILL_SAILS_SIZE]);
      const solid = solidPixels(sails);
      for (const [x, y] of solid) {
        expect(Math.hypot(x + 0.5 - middle, y + 0.5 - middle)).toBeLessThan(
          WINDMILL_SAIL_REACH + 3,
        );
      }
      return solid.length;
    });
    expect(Math.max(...sizes) / Math.min(...sizes)).toBeLessThan(1.06);
    // The hub they turn on is on the cap.
    expect(isOpaqueAt(sprite('windmill'), WINDMILL_HUB_AT.x, WINDMILL_HUB_AT.y)).toBe(true);
  });
});
