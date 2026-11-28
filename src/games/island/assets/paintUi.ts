// In-world UI sprites: the small arrow that bobs above things you can
// interact with, pointing down at them like in classic RPGs, and the star
// over the studio until the first visit, and the floating joystick (phones): a
// ring under the thumb with a round knob that follows the drag.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';

const ARROW_COLORS = {
  o: hexToRgba('#3a2416'), // outline
  w: hexToRgba('#fff6e0'), // lit face
  y: hexToRgba('#f8c040'), // warm shade on the lower half
} as const;

// prettier-ignore
const ARROW_ROWS = [
  'ooooooooo',
  'owwwwwwwo',
  '.owwwwwo.',
  '..oyyyo..',
  '...oyo...',
  '....o....',
] as const;

/** 9×6: a down-pointing arrowhead with a dark outline. */
function arrow(): PixelCanvas {
  return fromRows(ARROW_ROWS);
}

// prettier-ignore
const STAR_ROWS = [
  '.....o.....',
  '....oyo....',
  '....oyo....',
  'oooowyyoooo',
  'oywwwwyyyyo',
  '.oywwyyyyo.',
  '..oyyyyyo..',
  '..oyyoyyo..',
  '.oyyo.oyyo.',
  '.oyo...oyo.',
  '.oo.....oo.',
] as const;

/** Paints rows of 'o' (outline), 'w' (lit face) and 'y' (warm shade). */
function fromRows(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === 'o' || char === 'w' || char === 'y') setPixel(canvas, x, y, ARROW_COLORS[char]);
    });
  });
  return canvas;
}

export const PROMPT_KEY = 'prompt_interact';
/** The gold star that floats over the studio until the first visit. */
export const STUDIO_MARKER_KEY = 'marker_studio';
/** The floating joystick: its ring (where the thumb came down) and the knob that follows it. */
export const STICK_BASE_KEY = 'stick_base';
export const STICK_KNOB_KEY = 'stick_knob';
/** How far (sprite pixels) the knob can go from the middle of the ring. */
export const STICK_RANGE_PX = 11;

/** A round shape of a given radius, outlined, with an optional ring cut out of the middle. */
function disc(size: number, outer: number, inner: number, light: boolean): PixelCanvas {
  const c = createPixelCanvas(size, size);
  const mid = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - mid, y - mid);
      if (d > outer || d < inner) continue;
      const edge = d > outer - 1.2 || (inner > 0 && d < inner + 1.2);
      const top = y < mid - outer * 0.35 && x < mid + outer * 0.2;
      setPixel(c, x, y, edge ? ARROW_COLORS.o : light && top ? ARROW_COLORS.w : STICK_FACE);
    }
  }
  return c;
}

const STICK_FACE = hexToRgba('#f3e2bb');

export function paintUiSprites(): SpriteSource[] {
  return [
    { key: PROMPT_KEY, frames: [arrow()] },
    { key: STUDIO_MARKER_KEY, frames: [fromRows(STAR_ROWS)] },
    // The ring: 34×34, a band four pixels wide; the knob: 14×14, lit on top.
    { key: STICK_BASE_KEY, frames: [disc(34, 16.5, 12.5, false)] },
    { key: STICK_KNOB_KEY, frames: [disc(14, 6.5, 0, true)] },
  ];
}
