// Footprints in the snow (render/SnowFootprints): one boot print, pressed in a soft blue shadow,
// in three frames as it fills in again (fresh, older, nearly gone). `along` for walking up or down
// the screen, `across` for walking left or right. And the fox's paw print
// (render/FoxTrail), in the same three frames.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const FOOTPRINT_KEYS = { along: 'snow_print_along', across: 'snow_print_across' } as const;
export const PAW_PRINT_KEY = 'paw_print';
export const FOOTPRINT_FRAME_COUNT = 3;

/** Each frame's two shades (the print, and its deeper shadowed edge), fresh to faint. */
const SHADES: readonly (readonly [string, string])[] = [
  ['#9cadc6', '#8597b3'],
  ['#b2c1d5', '#a1b2c9'],
  ['#cbd6e3', '#c0cddc'],
];

// prettier-ignore
const ALONG = [
  'dd',
  'pp',
  'pp',
];
// prettier-ignore
const ACROSS = [
  'ddd',
  'ppp',
];

/** (No toes: at this size they'd read as an arrow, pointing the wrong way.) */
// prettier-ignore
const PAW = [
  'dd',
  'dp',
];

function print(rows: readonly string[], [light, deep]: readonly [string, string]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(canvas, 0, 0, rows, { p: hexToRgba(light), d: hexToRgba(deep) });
  return canvas;
}

export function paintFootprintSprites(): SpriteSource[] {
  return [
    { key: FOOTPRINT_KEYS.along, frames: SHADES.map((shades) => print(ALONG, shades)) },
    { key: FOOTPRINT_KEYS.across, frames: SHADES.map((shades) => print(ACROSS, shades)) },
    { key: PAW_PRINT_KEY, frames: SHADES.map((shades) => print(PAW, shades)) },
  ];
}
