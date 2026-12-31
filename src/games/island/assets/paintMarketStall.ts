// The market stall (48×44 over 3×1), open and closed. The produce keeps to the palette's exact colours:
// the seasons turn those into other fruit (`seasonColours.ts`).
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { board, upright } from './timber';

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;

/** A crate heaped with round produce (apples, sweet corn, cabbages) seen from the front. */
function crate(c: PixelCanvas, x: number, y: number, fruit: Rgba, shade: Rgba): void {
  const { base, light, dark, highlight } = PALETTE.bark;
  // The heap: three in front, two behind, each round with its own shine and shade.
  for (const [fx, fy] of [
    [x + 2, y - 2],
    [x + 6, y - 2],
    [x, y + 1],
    [x + 4, y + 1],
    [x + 8, y + 1],
  ] as const) {
    fillRect(c, fx + 1, fy, 2, 4, fruit);
    fillRect(c, fx, fy + 1, 4, 2, fruit);
    setPixel(c, fx + 3, fy + 2, shade);
    setPixel(c, fx + 2, fy + 3, shade);
    setPixel(c, fx + 1, fy + 3, shade);
    setPixel(c, fx + 3, fy, shade);
    setPixel(c, fx + 1, fy + 1, PALETTE.cabin.shine);
  }
  fillRect(c, x, y + 4, 12, 6, O);
  fillRect(c, x + 1, y + 4, 10, 2, light);
  fillRect(c, x + 1, y + 4, 4, 1, highlight);
  fillRect(c, x + 1, y + 6, 10, 1, dark);
  fillRect(c, x + 1, y + 7, 10, 2, base);
  fillRect(c, x + 1, y + 7, 10, 1, light);
}

/** Two fresh loaves at the front of the stall's counter: left x of each, and their top row (sprite pixels). */
export const STALL_LOAVES = { xs: [11, 30], top: 27, width: 7 } as const;
const CRUST = hexToRgba('#c98a4a');
const CRUST_LIGHT = hexToRgba('#e8b070');

/** A little round loaf with two scores across the top. */
function loaf(c: PixelCanvas, x: number, y: number): void {
  fillRect(c, x + 1, y, 5, 1, O);
  fillRect(c, x, y + 1, 7, 2, O);
  fillRect(c, x + 1, y + 1, 5, 2, CRUST);
  setPixel(c, x + 2, y + 1, CRUST_LIGHT);
  setPixel(c, x + 4, y + 1, CRUST_LIGHT);
  fillRect(c, x + 1, y + 3, 5, 1, O);
}

/** The awning's stripes are this wide (px); red first. */
const STRIPE = 6;
/** Rows of the awning's slope, lit at the top and in shade where it hangs. */
const AWNING = { top: 4, rows: 9 } as const;
const isRed = (x: number): boolean => Math.floor((x - 1) / STRIPE) % 2 === 0;

function awning(c: PixelCanvas): void {
  const { quilt, paper, cottage, roof } = PALETTE;
  for (let row = 0; row < AWNING.rows; row++) {
    // It slopes towards you: narrower at the back.
    const inset = Math.max(0, 2 - row);
    for (let x = 1 + inset; x < 47 - inset; x++) {
      const red = isRed(x);
      const fold = (x - 1) % STRIPE;
      let tone = red ? quilt.base : paper.base;
      if (row < 2) tone = red ? quilt.light : cottage.plasterLight;
      else if (row >= 7 || fold === STRIPE - 1) tone = red ? quilt.dark : paper.line;
      setPixel(c, x, AWNING.top + row, tone);
    }
  }
  fillRect(c, 4, AWNING.top, 12, 1, roof.highlight);
  // The hanging edge: a round scallop per stripe, with a line of shade under each.
  for (let x = 1; x < 47; x++) {
    const fold = (x - 1) % STRIPE;
    const drop = fold === 0 || fold === STRIPE - 1 ? 0 : 2;
    const edge = AWNING.top + AWNING.rows;
    for (let d = 0; d < drop; d++) setPixel(c, x, edge + d, isRed(x) ? quilt.base : paper.base);
    setPixel(c, x, edge + drop, O);
  }
  fillRect(c, 0, AWNING.top + 2, 1, AWNING.rows - 2, O);
  fillRect(c, 47, AWNING.top + 2, 1, AWNING.rows - 2, O);
  for (let x = 1; x < 47; x++) {
    const y = x < 3 || x > 44 ? AWNING.top + 1 - Math.min(x - 1, 46 - x) : AWNING.top - 1;
    setPixel(c, x, y, quilt.dark);
  }
}

/** The little golden sign on top. */
function stallSign(c: PixelCanvas, y: number): void {
  const { gold } = PALETTE;
  fillRect(c, 21, y, 6, 5, O);
  fillRect(c, 22, y + 1, 4, 3, gold.base);
  fillRect(c, 22, y + 1, 3, 1, gold.highlight);
  setPixel(c, 22, y + 2, gold.light);
}

/** The counter: a thick top over a front of upright boards. */
function counter(c: PixelCanvas): void {
  const rng = createRng(hashString('stall_counter'));
  fillRect(c, 1, 30, 46, 14, O);
  for (let x = 2; x < 46; x += 6) upright(c, x, 34, x + 6 > 46 ? 2 : 5, 9, WOOD, rng);
  board(c, 1, 30, 46, 3, WOOD, rng);
  fillRect(c, 2, 33, 44, 1, O); // in the shade of the top
  fillRect(c, 2, 42, 44, 1, WOOD.dark);
}

function poles(c: PixelCanvas): void {
  for (const x of [2, 43]) {
    fillRect(c, x, 8, 3, 23, O);
    fillRect(c, x + 1, 8, 1, 23, PALETTE.bark.light);
  }
}

/** 48×44 over 3×1: a counter of produce under a red-and-white striped awning. */
function marketStall(): PixelCanvas {
  const c = createPixelCanvas(48, 44);
  poles(c);
  stallSign(c, 0);
  awning(c);
  counter(c);
  crate(c, 5, 20, PALETTE.flowers.red.petal, PALETTE.quilt.dark);
  crate(c, 18, 20, PALETTE.flowers.yellow.petal, PALETTE.flowers.yellow.shade); // sweet corn
  crate(c, 31, 20, PALETTE.moss.light, PALETTE.moss.base);
  for (const x of STALL_LOAVES.xs) loaf(c, x, STALL_LOAVES.top);
  return c;
}

/** The stall's closed look (night): same size, so it swaps in place. */
export const MARKET_STALL_CLOSED_KEY = 'market_stall_closed';
const CLOTH = {
  base: hexToRgba('#8c9ab0'),
  shade: hexToRgba('#6f7c93'),
  light: hexToRgba('#a9b5c8'),
};

/**
 * The stall closed for the night: the awning rolled up under the sign, the
 * crates under a tied-down cloth, and the loaves taken in.
 */
function marketStallClosed(): PixelCanvas {
  const c = createPixelCanvas(48, 44);
  poles(c);
  // The awning, rolled up into a striped bar.
  stallSign(c, 1);
  fillRect(c, 0, 5, 48, 5, O);
  for (let x = 1; x < 47; x++) {
    const { quilt, paper, cottage } = PALETTE;
    setPixel(c, x, 6, isRed(x) ? quilt.light : cottage.plasterLight);
    setPixel(c, x, 7, isRed(x) ? quilt.base : paper.base);
    setPixel(c, x, 8, isRed(x) ? quilt.dark : paper.line);
  }
  counter(c);
  // A cloth over the crates, with a couple of folds, tied down at the corners.
  fillRect(c, 3, 20, 42, 11, O);
  fillRect(c, 4, 21, 40, 9, CLOTH.base);
  fillRect(c, 4, 21, 40, 2, CLOTH.light);
  for (const x of [17, 31]) fillRect(c, x, 23, 1, 7, CLOTH.shade);
  for (const x of [4, 43]) fillRect(c, x, 28, 1, 3, O);
  return c;
}

export function paintMarketStallSprites(): SpriteSource[] {
  return [
    { key: 'market_stall', frames: [marketStall()] },
    { key: MARKET_STALL_CLOSED_KEY, frames: [marketStallClosed()] },
  ];
}
