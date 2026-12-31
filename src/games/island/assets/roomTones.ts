// The colours and the little helpers the rooms' furniture shares: oak and walnut, hearthstone, linen,
// clay, glazed jugs and house plants, so everything indoors belongs together.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import {
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';

const tones = (
  outline: string,
  dark: string,
  base: string,
  light: string,
  highlight: string,
): Ramp => ({
  outline: hexToRgba(outline),
  dark: hexToRgba(dark),
  base: hexToRgba(base),
  light: hexToRgba(light),
  highlight: hexToRgba(highlight),
});

export const ROOM = {
  oak: tones('#4a2a16', '#7c4a26', '#a3683a', '#c08a52', '#dcae74'),
  walnut: tones('#33190f', '#56301c', '#77462a', '#96603a', '#b57e50'),
  hearth: tones('#4c4a50', '#77747a', '#9a979a', '#b8b4b0', '#d6d1c8'),
  linen: tones('#8d8478', '#c9bfae', '#ece4d4', '#f8f3e8', '#fffdf6'),
  leaf: tones('#143c26', '#22603a', '#3a8a4a', '#62b05a', '#96d273'),
  clay: tones('#6a2e1c', '#a04a2c', '#c9663c', '#e08a58', '#f2b184'),
  glaze: tones('#1f3a54', '#355c80', '#4f7fa8', '#8fc0dc', '#c8e6f2'),
  iron: tones('#1c1b20', '#2f2d35', '#4a4852', '#6e6c78', '#9a98a4'),
} as const;

/** Dark inside a bookcase or a hearth. */
export const INSIDE = { case: hexToRgba('#2a1510'), soot: hexToRgba('#1e1416') } as const;

/** Each piece's own steady random numbers (grain, which book goes where). */
export const rngFor = (piece: string): Rng => createRng(hashString(`room:${piece}`));

export function dab(
  canvas: PixelCanvas,
  spots: readonly (readonly [x: number, y: number])[],
  colour: Rgba,
): void {
  for (const [x, y] of spots) setPixel(canvas, x, y, colour);
}

/** The same colour, brighter (over 1) or darker (under 1). */
export function lit(colour: Rgba, by: number): Rgba {
  const part = (i: 0 | 1 | 2): number => Math.min(255, Math.round(colour[i] * by));
  return [part(0), part(1), part(2), 255];
}

/** A round pot, jug or jar: lit on its left, shaded on its right. */
export function vessel(
  canvas: PixelCanvas,
  x: number,
  y: number,
  width: number,
  height: number,
  ramp: Ramp,
): void {
  fillRect(canvas, x, y, width, height, ramp.base);
  fillRect(canvas, x, y, 1, height, ramp.light);
  fillRect(canvas, x + width - 1, y, 1, height, ramp.dark);
  setPixel(canvas, x, y, ramp.highlight);
}
