// Inside the bakery, the shop half: the tall shelves of bread, a basket of baguettes, the counter with
// its glass front full of cakes. (What hangs on the walls is in paintBakeryWall.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { BREAD_COLOURS, BREADS, type Bread } from './bakeryBreads';
import { fillShape, stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, lit, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen } = ROOM;
const CLOTH = {
  red: hexToRgba('#c04a4c'),
  dark: hexToRgba('#933640'),
  white: linen.light,
} as const;
const BRASS = PALETTE.gold;
/** (Not the window glass: that would light up at night like a house's windows.) */
const CASE = {
  back: hexToRgba('#5a382a'),
  low: hexToRgba('#6e4936'),
  glint: hexToRgba('#d4ecf0'),
  edge: hexToRgba('#8fb6c0'),
} as const;
/** Where the warm loaves stand on the counter (px from its sprite's left and top): they steam. */
export const COUNTER_LOAVES = { xs: [7, 16], top: 4 } as const;

const put = (c: PixelCanvas, bread: Bread, x: number, foot: number): void =>
  stamp(c, x, foot - BREADS[bread].length, BREADS[bread], BREAD_COLOURS);

/** A red and white checked cloth hanging over an edge, scalloped below. */
function gingham(c: PixelCanvas, x: number, y: number, width: number): void {
  for (let dx = 0; dx < width; dx++) {
    const red = Math.floor(dx / 2) % 2 === 0;
    setPixel(c, x + dx, y, red ? CLOTH.red : CLOTH.white);
    setPixel(c, x + dx, y + 1, red ? CLOTH.white : CLOTH.red);
    if (dx % 4 === 1 || dx % 4 === 2) setPixel(c, x + dx, y + 2, CLOTH.dark);
  }
}

/** The carved board along the top of the shelves. */
const SHELF_CREST = 7;
const SHELF_ROWS: readonly {
  readonly floor: number;
  readonly breads: readonly (readonly [Bread, number])[];
}[] = [
  { floor: 13, breads: [['round', 5], ['round', 14], ['tin', 25], ['tin', 34]] }, // prettier-ignore
  { floor: 25, breads: [['croissant', 5], ['croissant', 13], ['bun', 22], ['bun', 27], ['round', 33]] }, // prettier-ignore
  { floor: 37, breads: [['tin', 5], ['tin', 13], ['pie', 22], ['pie', 32]] }, // prettier-ignore
];

/** 48×47 over 3×1: three shelves of bread, cloths along the boards, an ear of wheat carved on top. */
function breadShelf(): PixelCanvas {
  const c = createPixelCanvas(48, SHELF_CREST + 40);
  const rng = rngFor('bread shelf');
  fillRect(c, 2, SHELF_CREST, 44, 38, INSIDE.case);
  for (let x = 9; x < 44; x += 7) fillRect(c, x, SHELF_CREST, 1, 38, lit(INSIDE.case, 0.72));
  for (const x of [1, 44]) upright(c, x, SHELF_CREST - 2, 3, 41, oak, rng);
  // The crest: an arched board with its edge lit, two ears of wheat meeting in the middle.
  const inCrest = (x: number, y: number): boolean =>
    x >= 1 && x <= 46 && y < SHELF_CREST && y >= 4 - 3.2 * Math.cos((x - 23.5) / 10) * (Math.abs(x - 23.5) < 16 ? 1 : 0); // prettier-ignore
  fillShape(c, inCrest, oak.base);
  for (let x = 1; x < 47; x++) {
    for (let y = 1; y < SHELF_CREST; y++) {
      if (!inCrest(x, y)) continue;
      setPixel(c, x, y, oak.highlight);
      setPixel(c, x, y + 1, oak.light);
      break;
    }
  }
  fillRect(c, 1, SHELF_CREST - 1, 46, 1, oak.dark);
  // prettier-ignore
  stamp(c, 16, 3, ['..w.w.w..w.w.w..', 'wwwwwwwwwwwwwwww', '..w.w.w..w.w.w..'], { w: BRASS.base });
  dab(c, [[18, 3], [20, 3], [22, 3]], BRASS.highlight); // prettier-ignore
  for (const { floor, breads } of SHELF_ROWS) {
    const y = SHELF_CREST + floor;
    fillRect(c, 4, y - 1, 40, 1, lit(INSIDE.case, 0.6));
    for (const [bread, x] of breads) put(c, bread, x, y);
    board(c, 4, y, 40, 2, oak, rng);
    if (floor < 37) gingham(c, 4, y, 40);
  }
  rimAround(c);
  return c;
}

/** 16×28 over 1×1: baguettes standing in a wicker basket, a cloth folded over its rim. */
function baguetteBasket(): PixelCanvas {
  const c = createPixelCanvas(16, 28);
  for (const [x, foot] of [
    [6, 14],
    [2, 16],
    [10, 16],
    [4, 18],
    [8, 18],
  ] as const) {
    // prettier-ignore
    put(c, 'baguette', x, foot);
  }
  const wicker = PALETTE.thatch;
  for (let y = 16; y < 27; y++) {
    const half = 6.9 - (y - 16) * 0.14;
    for (let x = 0; x < 16; x++) {
      const at = (x + 0.5 - 8) / half;
      if (Math.abs(at) > 1) continue;
      const over = (Math.floor(x / 2) + Math.floor((y - 16) / 2)) % 2 === 0;
      const tone = over ? (at < -0.3 ? wicker.highlight : at > 0.6 ? wicker.base : wicker.light) : at > 0.5 ? wicker.outline : wicker.dark; // prettier-ignore
      setPixel(c, x, y, tone);
    }
  }
  fillRect(c, 1, 14, 14, 2, wicker.light);
  for (let x = 1; x < 15; x += 2) setPixel(c, x, 15, wicker.dark);
  // The cloth's corner hanging over the front.
  gingham(c, 4, 14, 8);
  // prettier-ignore
  stamp(c, 5, 16, ['rwrwrw', '.wrwr.', '..rw..'], { r: CLOTH.red, w: CLOTH.white });
  rimAround(c);
  return c;
}

/** One glass case in the counter's front: its cakes on paper doilies, light lying on the glass. */
function glassCase(
  c: PixelCanvas,
  left: number,
  cakes: readonly (readonly [Bread, number])[],
): void {
  fillRect(c, left, 14, 28, 14, walnut.outline);
  fillRect(c, left + 1, 15, 26, 12, CASE.back);
  fillRect(c, left + 1, 21, 26, 6, CASE.low);
  fillRect(c, left + 1, 26, 26, 1, linen.light);
  for (let x = left + 2; x < left + 27; x += 2) setPixel(c, x, 26, linen.dark);
  for (const [cake, x] of cakes) put(c, cake, x, 26);
  fillRect(c, left + 1, 15, 26, 1, CASE.edge);
  for (let i = 0; i < 4; i++) {
    setPixel(c, left + 5 - i, 16 + i, CASE.glint);
    setPixel(c, left + 26 - i, 18 + i, CASE.glint);
    setPixel(c, left + 26 - i, 20 + i, CASE.glint);
  }
}

/** 64×32 over 4×1: the counter: loaves and a cake on top, more cakes behind the glass below. */
function counter(): PixelCanvas {
  const c = createPixelCanvas(64, 32);
  const rng = rngFor('bakery counter');
  const top = 8;
  fillRect(c, 2, 13, 60, 16, oak.base);
  for (const x of [1, 31, 61]) upright(c, x, 13, 2, 16, oak, rng);
  board(c, 1, 28, 62, 3, walnut, rng); // the plinth
  glassCase(c, 3, [['cake', 4], ['tart', 16], ['tart', 23]]); // prettier-ignore
  glassCase(c, 33, [['pie', 35], ['croissant', 46], ['bun', 54]]); // prettier-ignore
  board(c, 1, top, 62, 3, oak, rng);
  fillRect(c, 1, top, 62, 1, oak.highlight);
  fillRect(c, 1, top + 3, 62, 1, oak.base);
  fillRect(c, 1, top + 4, 62, 1, walnut.outline);
  // On top: a bread board, a brass bell, and a cake on its stand.
  fillRect(c, 5, top, 22, 1, PALETTE.heartwood.light);
  fillRect(c, 5, top + 1, 22, 1, PALETTE.heartwood.dark);
  stamp(c, 34, 4, ['..k..', '.hbd.', 'hbbbd', 'kkkkk'], {
    h: BRASS.highlight,
    b: BRASS.base,
    d: BRASS.dark,
    k: BRASS.outline,
  });
  fillRect(c, 47, top - 1, 12, 1, linen.highlight);
  fillRect(c, 48, top, 10, 1, linen.dark);
  fillRect(c, 52, top + 1, 3, 1, linen.base);
  rimAround(c);
  put(c, 'round', COUNTER_LOAVES.xs[0] - 2, top + 1);
  put(c, 'round', COUNTER_LOAVES.xs[1] - 1, top + 1);
  put(c, 'cake', 47, top);
  return c;
}

export function paintBakeryShopSprites(): SpriteSource[] {
  return [
    { key: 'bread_shelf', frames: [breadShelf()] },
    { key: 'baguette_basket', frames: [baguetteBasket()] },
    { key: 'bakery_counter', frames: [counter()] },
  ];
}
