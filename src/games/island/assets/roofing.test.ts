import { describe, expect, it } from 'vitest';
import {
  createPixelCanvas,
  getPixel,
  isOpaqueAt,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { CABIN_CHIMNEY_TOP } from './paintCabin';
import { HOUSE_CHIMNEY_TOPS } from './paintHouses';
import { ROOF_RAMPS, roofPixels } from './paintRoofSnow';
import { STUDIO_CHIMNEY_TOP } from './paintStudio';
import { PALETTE } from './palette';
import { layRoof, roofTones, type RoofLay } from './roofing';

const sources = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));
const sprite = (key: string): PixelCanvas => {
  const found = sources.get(key);
  if (!found) throw new Error(`missing ${key}`);
  return found;
};
const same = (a: Rgba, b: Rgba): boolean => a.every((part, i) => part === b[i]);
const isGlass = (colour: Rgba): boolean =>
  same(colour, PALETTE.cabin.glass) || same(colour, PALETTE.cabin.shine);

/** Every house and its size, which its place on the map and its doors depend on. */
const HOUSES = [
  ['cabin', 96, 80],
  ['studio', 112, 80],
  ['house_stone', 80, 80],
  ['house_log', 80, 80],
  ['house_thatch', 80, 80],
  ['house_bakery', 80, 80],
  ['farmhouse', 80, 80],
  ['post_office', 80, 80],
  ['woodcutter_cabin', 96, 80],
  ['inn', 96, 112],
] as const;

describe('the redrawn houses', () => {
  it.each(HOUSES)('keeps %s its size', (key, width, height) => {
    expect([sprite(key).width, sprite(key).height]).toEqual([width, height]);
  });

  it.each(HOUSES)('gives %s window glass to glow at night', (key) => {
    const canvas = sprite(key);
    let glass = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) if (isGlass(getPixel(canvas, x, y))) glass++;
    }
    expect(glass).toBeGreaterThan(10);
  });

  it.each(HOUSES)('lays %s a roof of many tones, all of which the snow finds', (key) => {
    const canvas = sprite(key);
    const roof = roofPixels(canvas, ROOF_RAMPS[key] ?? []);
    const tones = new Set(
      [...roof.keys()].map((i) =>
        getPixel(canvas, i % canvas.width, Math.floor(i / canvas.width)).join(),
      ),
    );
    expect(roof.size).toBeGreaterThan(canvas.width * 5);
    expect(tones.size).toBeGreaterThan(3);
  });

  it('lets the smoke out at the top of each chimney', () => {
    const tops = { cabin: CABIN_CHIMNEY_TOP, ...HOUSE_CHIMNEY_TOPS, studio: STUDIO_CHIMNEY_TOP };
    for (const [key, top] of Object.entries(tops)) {
      if (!top) throw new Error(`${key} has no chimney`);
      const canvas = sprite(key);
      const near = [-3, -2, -1, 0, 1, 2, 3].some((dx) =>
        [0, 1, 2, 3].some((dy) =>
          isOpaqueAt(canvas, Math.round(top.x) + dx, Math.round(top.y) + dy),
        ),
      );
      expect(near, `${key}: a chimney right under its smoke`).toBe(true);
    }
  });
});

describe('layRoof', () => {
  it.each(['round', 'slate', 'shake', 'pantile'] as const)(
    'covers the whole roof in %s, only in the tones the snow knows',
    (lay: RoofLay) => {
      const canvas = createPixelCanvas(40, 30);
      layRoof(canvas, 4, 24, () => [5, 34], PALETTE.slate, lay);
      const tones = [...roofTones(PALETTE.slate), PALETTE.slate.outline];
      for (let y = 5; y < 24; y++) {
        for (let x = 6; x < 34; x++) {
          const colour = getPixel(canvas, x, y);
          expect(
            tones.some((tone) => same(tone, colour)),
            `${String(x)},${String(y)}`,
          ).toBe(true);
        }
      }
      expect(isOpaqueAt(canvas, 2, 10)).toBe(false);
    },
  );
});
