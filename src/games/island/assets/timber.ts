// How the village's wooden and iron things are painted: boards with grain, round posts, and an outline
// that takes its colour from what it goes round (deep on the shaded side, softer where the light
// falls, from the top-left), so small things look round and warm instead of boxed in.
import type { Rng } from '@/shared/engine/random';
import {
  fillRect,
  getPixel,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';

/** How dark the outline is beside a colour: red, green, blue shares (shade is warm, not black). */
const RIM = { shade: [0.4, 0.32, 0.34], lit: [0.6, 0.5, 0.48] } as const;
/** A pale thing keeps a visible rim, a dark one never goes blacker than this. */
const DARKEST = 26;

/** The outline beside a colour: on the lit side of a thing, or on its shaded side. */
export const rimOf = (colour: Rgba, lit: boolean): Rgba => rim(colour, lit ? RIM.lit : RIM.shade);

function rim(colour: Rgba, share: readonly [number, number, number]): Rgba {
  const part = (i: 0 | 1 | 2): number => Math.max(DARKEST, Math.round(colour[i] * share[i]));
  return [part(0), part(1), Math.max(DARKEST - 4, Math.round(colour[2] * share[2])), 255];
}

/** Goes round everything painted so far (on the clear pixels beside it). */
export function rimAround(canvas: PixelCanvas): void {
  const rims: [x: number, y: number, colour: Rgba][] = [];
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < canvas.width && y < canvas.height && isOpaqueAt(canvas, x, y);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (solid(x, y)) continue;
      // Shaded: below or right of the thing. Lit: above or left of it.
      if (solid(x, y - 1)) rims.push([x, y, rimOf(getPixel(canvas, x, y - 1), false)]);
      else if (solid(x - 1, y)) rims.push([x, y, rimOf(getPixel(canvas, x - 1, y), false)]);
      else if (solid(x + 1, y)) rims.push([x, y, rimOf(getPixel(canvas, x + 1, y), true)]);
      else if (solid(x, y + 1)) rims.push([x, y, rimOf(getPixel(canvas, x, y + 1), true)]);
    }
  }
  for (const [x, y, colour] of rims) setPixel(canvas, x, y, colour);
}

/** A board lying across: lit along the top, shaded along the foot, with a few strokes of grain. */
export function board(
  canvas: PixelCanvas,
  x: number,
  y: number,
  width: number,
  height: number,
  tones: Ramp,
  rng: Rng,
): void {
  fillRect(canvas, x, y, width, height, tones.base);
  fillRect(canvas, x, y, width, 1, tones.light);
  if (height > 1) fillRect(canvas, x, y + height - 1, width, 1, tones.dark);
  setPixel(canvas, x, y, tones.highlight);
  if (width > 8) fillRect(canvas, x + rng.int(2, 4), y, rng.int(2, 4), 1, tones.highlight);
  for (let row = y + 1; row < y + height - 1; row++) {
    for (let at = x + rng.int(1, 5); at < x + width - 2; at += rng.int(5, 9)) {
      fillRect(
        canvas,
        at,
        row,
        Math.min(rng.int(1, 3), x + width - at),
        1,
        rng.chance(0.65) ? tones.dark : tones.light,
      );
    }
  }
}

/** A board standing up: lit down its left side, shaded down its right. */
export function upright(
  canvas: PixelCanvas,
  x: number,
  y: number,
  width: number,
  height: number,
  tones: Ramp,
  rng: Rng,
): void {
  fillRect(canvas, x, y, width, height, tones.base);
  fillRect(canvas, x, y, 1, height, tones.light);
  if (width > 1) fillRect(canvas, x + width - 1, y, 1, height, tones.dark);
  for (let at = y + rng.int(1, 4); at < y + height - 2 && width > 2; at += rng.int(4, 7)) {
    fillRect(canvas, x + rng.int(1, width - 2), at, 1, rng.int(1, 3), tones.dark);
  }
}
