// In-world UI sprites: the small arrow that bobs above things you can
// interact with, pointing down at them like in classic RPGs, and the star
// over the studio until the first visit, the floating joystick (phones): a
// ring under the thumb with a round knob that follows the drag, and the marks a tap leaves.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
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
/** The ring lit up: running. */
export const STICK_RUN_KEY = 'stick_base_run';
/** How far (sprite pixels) the knob can go from the middle of the ring: onto the ring itself. */
export const STICK_RANGE_PX = 26;
/** What a tap leaves: a ring on the ground closing in (then resting), a corner, and "no way there". */
export const TAP_GROUND_KEY = 'tap_ground';
export const TAP_CORNER_KEY = 'tap_corner';
export const TAP_NOWHERE_KEY = 'tap_nowhere';

/** A round shape of a given radius, outlined, with an optional ring cut out of the middle. */
function disc(
  size: number,
  outer: number,
  inner: number,
  light: boolean,
  face: Rgba = STICK_FACE,
): PixelCanvas {
  const c = createPixelCanvas(size, size);
  const mid = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - mid, y - mid);
      if (d > outer || d < inner) continue;
      const edge = d > outer - 1.2 || (inner > 0 && d < inner + 1.2);
      const top = y < mid - outer * 0.35 && x < mid + outer * 0.2;
      setPixel(c, x, y, edge ? ARROW_COLORS.o : light && top ? ARROW_COLORS.w : face);
    }
  }
  return c;
}

const STICK_FACE = hexToRgba('#f3e2bb');

const GROUND_RING = { width: 24, height: 18 } as const;
/** An outlined ring lying on the ground, `radius` wide each way and a third less deep. */
function groundRing(radius: number): PixelCanvas {
  const { width, height } = GROUND_RING;
  const c = createPixelCanvas(width, height);
  const out = (x: number, y: number): number =>
    Math.hypot(x - (width - 1) / 2, (y - (height - 1) / 2) * 1.5);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.abs(out(x, y) - radius);
      if (d < 1.1) setPixel(c, x, y, ARROW_COLORS.w);
      else if (d < 2.1) setPixel(c, x, y, ARROW_COLORS.o);
    }
  }
  return c;
}

/** Top left, top right, bottom left, bottom right: whether the corner is on the right, and low. */
const CORNER_TURNS = [
  [false, false],
  [true, false],
  [false, true],
  [true, true],
] as const;
// prettier-ignore
const CORNER_ROWS = [
  'oooooo.',
  'owwwwo.',
  'owyyoo.',
  'owyo...',
  'owoo...',
  'ooo....',
];
/** One of the four corners round somebody or something you tapped. */
function corner(right: boolean, low: boolean): PixelCanvas {
  const rows = low ? [...CORNER_ROWS].reverse() : CORNER_ROWS;
  return fromRows(right ? rows.map((row) => [...row].reverse().join('')) : rows);
}

// prettier-ignore
const CROSS_ROWS = [
  'oo.....oo',
  'owo...owo',
  '.owo.owo.',
  '..owowo..',
  '...owo...',
  '..owowo..',
  '.owo.owo.',
  'owo...owo',
  'oo.....oo',
];

export function paintUiSprites(): SpriteSource[] {
  return [
    { key: PROMPT_KEY, frames: [arrow()] },
    { key: STUDIO_MARKER_KEY, frames: [fromRows(STAR_ROWS)] },
    // The ring: 60×60, a band five pixels wide (gold when running); the knob: 22×22, lit on top.
    { key: STICK_BASE_KEY, frames: [disc(60, 29.5, 24.5, false)] },
    { key: STICK_RUN_KEY, frames: [disc(60, 29.5, 24.5, false, ARROW_COLORS.y)] },
    { key: STICK_KNOB_KEY, frames: [disc(22, 10.5, 0, true)] },
    // (Flattened: it lies on the ground.)
    ...[10, 7.5, 6.5].map((radius, i) => ({
      key: `${TAP_GROUND_KEY}.${String(i)}`,
      frames: [groundRing(radius)],
    })),
    ...CORNER_TURNS.map(([right, low], i) => ({
      key: `${TAP_CORNER_KEY}.${String(i)}`,
      frames: [corner(right, low)],
    })),
    { key: TAP_NOWHERE_KEY, frames: [fromRows(CROSS_ROWS)] },
  ];
}
