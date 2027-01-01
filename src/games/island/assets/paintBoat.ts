// The little cargo sailboat that comes to the dock some mornings, with its sailor in the stern: from the
// side (facing right, mirrored for left) and end on (coming towards you or going away), each under sail,
// moored with the sail furled, and the sailor lifting a crate ashore. Plus the crate and the sack it leaves
// on the shore. Red and cream, planked below, a pennant at the masthead. Lit from the top-left.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

export const BOAT_KEYS = {
  side: 'boat_side',
  end: 'boat_end',
  crate: 'boat_crate',
  sack: 'boat_sack',
} as const;
/** Both views' frames: under sail, moored (sail furled), lifting a crate. */
export const BOAT_FRAMES = { sailing: 0, moored: 1, lifting: 2 } as const;

const WOOD = PALETTE.dock;
const RED = PALETTE.roof;
const SACK = PALETTE.fence;
const CREAM = { light: hexToRgba('#fffaf0'), base: hexToRgba('#f4ead4'), dark: hexToRgba('#dccdaa'), deep: hexToRgba('#bda87e') }; // prettier-ignore
/** The sailor: white cap with a navy band, navy coat, a ruddy face and a short beard. */
const SAILOR: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#ffffff'),
  v: hexToRgba('#dfe3ee'),
  n: hexToRgba('#2a3866'),
  c: hexToRgba('#4560a0'),
  C: hexToRgba('#34498a'),
  s: hexToRgba('#f6cda4'),
  S: hexToRgba('#dfa67e'),
  e: hexToRgba('#4a2a1c'),
  b: hexToRgba('#a8683c'),
  y: PALETTE.gold.light,
};
const SIDE_ON = ['.wwwv.', 'wwwwvv', 'nnnnnn', 'sSsses', '.sbbb.', '.ccCC.', 'cccCCC', 'cyCCCC'];
const FACING = ['.wwwv.', 'wwwwvv', 'nnnnnn', 'sesses', '.bbbb.', '.ccCC.', 'ccyCCC', 'ccCCCC'];

const SIDE = { width: 28, height: 26, mast: 16 } as const;
const END = { width: 16, height: 26, mast: 9 } as const;
/** The rows the gunwale and the keel lie on, amidships. */
const HULL = { top: 18, bottom: 24 } as const;

/** The hull's colour, so many rows below its gunwale: rail, red strakes, a cream line, bare planks. */
function strake(row: number, lit: boolean): Rgba {
  if (row === 0) return lit ? WOOD.highlight : WOOD.light;
  if (row === 1) return lit ? RED.light : RED.base;
  if (row === 2) return lit ? RED.base : RED.dark;
  if (row === 3) return lit ? CREAM.base : CREAM.dark;
  return row === 4 ? WOOD.base : WOOD.dark;
}

/** From the side: the sheer rising to the bow, the stem raked back to the keel. */
function hullSide(c: PixelCanvas): void {
  for (let x = 1; x < SIDE.width - 1; x++) {
    const ahead = Math.max(0, (x - 12) / 14);
    const astern = Math.max(0, (12 - x) / 11);
    const top = HULL.top - Math.round(3 * ahead ** 2 + astern ** 2);
    const bottom = HULL.bottom - Math.round(7 * ahead ** 3.4 + 3 * astern ** 5);
    for (let y = top; y <= bottom; y++) setPixel(c, x, y, strake(y - top, x < 19));
  }
}

/** End on: a round U, widest at the gunwale. */
function hullEnd(c: PixelCanvas): void {
  const middle = END.width / 2;
  for (let y = HULL.top; y <= HULL.bottom; y++) {
    const row = y - HULL.top;
    const half = [7, 7, 7, 6, 5, 4, 2][row] ?? 0;
    for (let x = middle - half; x < middle + half; x++)
      setPixel(c, x, y, strake(row, x < middle + 2));
  }
}

/** One row of sail, from the mast out to its edge: bellied, so bright in the middle; a seam every few rows. */
function sailRow(c: PixelCanvas, mast: number, dir: 1 | -1, y: number, reach: number): void {
  for (let i = 1; i <= reach; i++) {
    const out = i / Math.max(3, reach);
    const tone = out > 0.85 ? CREAM.deep : y % 5 === 1 ? CREAM.dark : out < 0.3 ? CREAM.base : out < 0.7 ? CREAM.light : CREAM.base; // prettier-ignore
    setPixel(c, mast + i * dir, y, tone);
  }
}

/** The mast, its pennant flying, and (when the sail is down) nothing else. Painted over the outlines: it is thin. */
function mast(c: PixelCanvas, x: number): void {
  fillRect(c, x, 1, 1, HULL.top - 1, WOOD.dark);
  setPixel(c, x, 0, PALETTE.gold.base);
  fillRect(c, x - 3, 1, 3, 1, RED.light);
  fillRect(c, x - 4, 2, 4, 1, RED.base);
  setPixel(c, x - 1, 3, RED.dark);
}

/** The crate held up over the side, arms round it. */
function lifted(c: PixelCanvas, x: number, y: number): void {
  const rng = rngFor('lifted crate');
  board(c, x, y, 6, 2, WOOD, rng);
  board(c, x, y + 2, 6, 3, WOOD, rng);
  for (const at of [x, x + 5]) fillRect(c, at, y, 1, 5, WOOD.dark);
}

function paintSide(frame: number): PixelCanvas {
  const c = createPixelCanvas(SIDE.width, SIDE.height);
  const at = SIDE.mast;
  const foot = HULL.top - 3;
  if (frame === BOAT_FRAMES.sailing) {
    // The mainsail behind the mast, a small jib before it.
    for (let y = 3; y < foot; y++) sailRow(c, at, -1, y, Math.min(9, Math.floor((y - 1) * 0.72)));
    for (let y = 4; y < foot + 1; y++) sailRow(c, at, 1, y, Math.floor((y - 3) * 0.55));
    fillRect(c, at - 9, foot, 9, 1, WOOD.base);
  } else {
    // Furled along the boom, lashed down.
    fillRect(c, at - 8, foot - 1, 8, 1, CREAM.light);
    fillRect(c, at - 9, foot, 9, 1, CREAM.dark);
    fillRect(c, at - 9, foot + 1, 9, 1, WOOD.base);
    for (const dx of [3, 6]) fillRect(c, at - dx, foot - 1, 1, 2, RED.base);
  }
  stamp(c, 2, HULL.top - 8, SIDE_ON, SAILOR);
  if (frame === BOAT_FRAMES.lifting) {
    lifted(c, 7, HULL.top - 13);
    for (let i = 0; i < 4; i++) setPixel(c, 7 + Math.floor(i / 2), HULL.top - 5 - i, SAILOR['c'] ?? RED.base); // prettier-ignore
  }
  hullSide(c);
  rimAround(c);
  mast(c, at);
  return c;
}

function paintEnd(frame: number): PixelCanvas {
  const c = createPixelCanvas(END.width, END.height);
  const at = END.mast;
  const foot = HULL.top - 3;
  if (frame === BOAT_FRAMES.sailing) {
    // The sail nearly edge on: a bellied sliver beside the mast.
    for (let y = 3; y < foot; y++) sailRow(c, at, 1, y, y < 5 ? 2 : y < 12 ? 4 : 3);
    fillRect(c, at + 1, foot, 4, 1, WOOD.base);
  } else {
    fillRect(c, at - 1, foot - 1, 4, 2, CREAM.base);
    setPixel(c, at + 2, foot, CREAM.dark);
    fillRect(c, at + 1, foot - 1, 1, 2, RED.base);
  }
  stamp(c, 2, HULL.top - 8, FACING, SAILOR);
  if (frame === BOAT_FRAMES.lifting) lifted(c, 2, HULL.top - 13);
  hullEnd(c);
  rimAround(c);
  mast(c, at);
  return c;
}

/** A crate like the village's: boards in a frame, braced across. */
function paintCrate(): PixelCanvas {
  const c = createPixelCanvas(10, 9);
  const rng = rngFor('boat crate');
  for (const x of [1, 4, 6]) upright(c, x, 1, 3, 7, WOOD, rng);
  for (let i = 0; i < 5; i++) fillRect(c, 2 + i, 6 - i, 2, 1, WOOD.highlight);
  for (const y of [1, 7]) fillRect(c, 1, y, 8, 1, y === 1 ? WOOD.highlight : WOOD.light);
  for (const x of [1, 8]) fillRect(c, x, 1, 1, 7, x === 1 ? WOOD.highlight : WOOD.base);
  rimAround(c);
  return c;
}

/** A plump sack, tied at the neck with red string. */
function paintSack(): PixelCanvas {
  const c = createPixelCanvas(9, 9);
  // prettier-ignore
  stamp(c, 1, 0, [
    '..hlb..',
    '...tt..',
    '..hlb..',
    '.hhllb.',
    'hhlllbb',
    'hlllbbd',
    'lllbbdd',
    '.bbddd.',
  ], { h: SACK.highlight, l: SACK.light, b: SACK.base, d: SACK.dark, t: RED.base });
  rimAround(c);
  return c;
}

export function paintBoatSprites(): SpriteSource[] {
  const frames = [BOAT_FRAMES.sailing, BOAT_FRAMES.moored, BOAT_FRAMES.lifting];
  return [
    { key: BOAT_KEYS.side, frames: frames.map(paintSide) },
    { key: BOAT_KEYS.end, frames: frames.map(paintEnd) },
    { key: BOAT_KEYS.crate, frames: [paintCrate()] },
    { key: BOAT_KEYS.sack, frames: [paintSack()] },
  ];
}
