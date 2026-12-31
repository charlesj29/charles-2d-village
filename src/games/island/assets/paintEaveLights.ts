// String lights along the eaves in winter (render/EaveLights): for each home, an overlay the size of
// its sprite with a bulb every few pixels just under the roof's bottom edge, following it down the
// slopes of a gable as well as along the flat. Two frames: the colours step along a bulb between
// them, so the string twinkles. The roof is found the way the roof snow finds it (`roofPixels`).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { ROOF_RAMPS, roofPixels } from './paintRoofSnow';

/** Atlas key of a building's eave lights. */
export const eaveLightsKey = (spriteKey: string): string => `${spriteKey}_eave_lights`;
export const EAVE_LIGHTS_FRAME_COUNT = 2;

/** The homes that put up lights (not the barns, the coop, the lighthouse or the windmill). */
export const EAVE_LIGHT_BUILDINGS: readonly string[] = [
  'cabin',
  'house_stone',
  'house_log',
  'house_thatch',
  'house_bakery',
  'farmhouse',
  'post_office',
  'studio',
  'woodcutter_cabin',
  'tea_house',
  'inn',
];

const BULBS = ['#ff5a4a', '#ffd040', '#5ae06a', '#6ab8ff', '#fff6d8'].map((hex) => hexToRgba(hex));
/** A bulb every this many pixels along the eave. */
const BULB_EVERY_PX = 3;

/**
 * Under the roof's bottom edge: for each column, the pixel just below the lowest roof pixel, if the
 * building goes on below it (a wall or the roof's outline, not thin air past the eaves).
 */
export function eaveLine(canvas: PixelCanvas, roof: ReadonlyMap<number, unknown>): number[] {
  const { width, height } = canvas;
  const line: number[] = [];
  for (let x = 0; x < width; x++) {
    let lowest = -1;
    for (let y = 0; y < height; y++) if (roof.has(y * width + x)) lowest = y;
    const below = lowest + 1;
    if (lowest < 0 || below >= height || getPixel(canvas, x, below)[3] === 0) continue;
    line.push(below * width + x);
  }
  return line;
}

function eaveLights(canvas: PixelCanvas, spriteKey: string, frame: number): PixelCanvas {
  const { width, height } = canvas;
  const out = createPixelCanvas(width, height);
  const ramps = ROOF_RAMPS[spriteKey];
  if (!ramps) return out;
  const line = eaveLine(canvas, roofPixels(canvas, ramps));
  line.forEach((i, n) => {
    if (n % BULB_EVERY_PX !== 1) return;
    const bulb = BULBS[(Math.floor(n / BULB_EVERY_PX) + frame) % BULBS.length];
    if (bulb) setPixel(out, i % width, Math.floor(i / width), bulb);
  });
  return out;
}

/** A `<key>_eave_lights` overlay for each home (from its first frame, in two twinkling frames). */
export function paintEaveLights(sources: readonly SpriteSource[]): SpriteSource[] {
  return sources.flatMap((source) => {
    const first = source.frames[0];
    if (!first || !EAVE_LIGHT_BUILDINGS.includes(source.key) || !ROOF_RAMPS[source.key]) return [];
    return [
      {
        key: eaveLightsKey(source.key),
        frames: Array.from({ length: EAVE_LIGHTS_FRAME_COUNT }, (_, f) =>
          eaveLights(first, source.key, f),
        ),
      },
    ];
  });
}
