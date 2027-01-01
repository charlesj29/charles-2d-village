// Inside the bakery, the working half: the floury kneading table and the dough on it, the sacks of
// flour, the baker's trays and the bun you take with you. (The oven is in paintOven.ts, the shop half in
// paintBakeryShop.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { BREAD_COLOURS, BREADS } from './bakeryBreads';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { FLAME_FRAME_COUNT } from './paintFlames';
import { paintOven, paintOvenGlow, paintOvenHearth } from './paintOven';
import { dab, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

export const BAKERY_KEYS = {
  oven: 'brick_oven',
  dough: 'bakery_dough',
  /** What the baker carries: dough to the oven, bread to the shelves. */
  doughTray: 'bakery_tray_dough',
  breadTray: 'bakery_tray_bread',
  bun: 'bakery_bun',
  glow: 'glow_oven',
} as const;
export const OVEN_FRAME_COUNT = FLAME_FRAME_COUNT;
/** The dough pressed flat, folded over, round again. */
export const DOUGH_FRAME_COUNT = 4;

const FLOUR = { base: hexToRgba('#fdf6e6'), shade: hexToRgba('#e0d2b6') } as const;
const DOUGH = {
  o: hexToRgba('#a98252'),
  h: hexToRgba('#fffaec'),
  w: hexToRgba('#f6e5bd'),
  s: hexToRgba('#dfc48f'),
} as const;

/** Beech, scrubbed pale every evening. */
const SCRUBBED = {
  outline: hexToRgba('#6b4a30'),
  dark: hexToRgba('#b08a60'),
  base: hexToRgba('#cfac80'),
  light: hexToRgba('#e2c69c'),
  highlight: hexToRgba('#f2dfbc'),
} as const;

/** 48×24 over 3×1: the floury table, a rolling pin and a bowl on it (the dough is drawn over). */
function doughTable(): PixelCanvas {
  const c = createPixelCanvas(48, 24);
  const { oak, glaze } = ROOM;
  const rng = rngFor('dough table');
  for (const x of [3, 42]) upright(c, x, 14, 3, 9, oak, rng);
  fillRect(c, 6, 18, 36, 2, oak.base);
  fillRect(c, 6, 19, 36, 1, oak.dark);
  for (let i = 0; i < 3; i++) board(c, 1, 3 + i * 3, 46, 3, SCRUBBED, rng);
  fillRect(c, 1, 12, 46, 2, SCRUBBED.dark);
  fillRect(c, 1, 14, 46, 1, SCRUBBED.outline);
  // Flour where the kneading is done, dusted thinner at the edge.
  fillShape(c, (x, y) => insideEllipse(x, y, 24, 7.5, 12, 4) && (x + y * 2) % 5 !== 0, FLOUR.shade);
  fillShape(
    c,
    (x, y) => insideEllipse(x, y, 24, 7.5, 10, 3.2) && (x + y * 2) % 7 !== 0,
    FLOUR.base,
  );
  dab(c, [[10, 4], [12, 11], [36, 11], [35, 4], [14, 3]], FLOUR.base); // prettier-ignore
  // The rolling pin, and a striped bowl heaped with flour.
  fillRect(c, 2, 6, 10, 2, PALETTE.heartwood.light);
  fillRect(c, 2, 8, 10, 1, PALETTE.heartwood.dark);
  for (const x of [2, 11]) fillRect(c, x, 6, 1, 3, hexToRgba('#b8434a'));
  fillRect(c, 3, 9, 9, 1, SCRUBBED.dark);
  fillShape(c, (x, y) => y >= 5 && insideEllipse(x, y, 42, 5, 4.6, 4.6), glaze.base);
  fillRect(c, 38, 5, 2, 2, glaze.light);
  fillRect(c, 39, 7, 6, 1, ROOM.linen.light);
  fillRect(c, 45, 5, 1, 2, glaze.dark);
  fillShape(c, (x, y) => y < 5 && insideEllipse(x, y, 42, 5, 4, 2.8), FLOUR.base);
  setPixel(c, 44, 4, FLOUR.shade);
  rimAround(c);
  return c;
}

const DOUGH_ROWS: readonly (readonly string[])[] = [
  ['....oooooo....', '..oohhwwwwoo..', '.ohhwwwwwwwso.', '.owwwwwwwwsso.', '..oosssssoo...'],
  ['..............', '..oooooooooo..', '.ohhhwwwwwwwo.', 'owwwwwwwwwwsso', '.oooooooooooo.'],
  ['..............', '.ooooooooooo..', 'ohhwwwowwwwwo.', 'owwwwwosswwsso', '.oooooooooooo.'],
  ['...oooooooo...', '..ohhwwowwwo..', '.ohwwwoswwwso.', '.owwwwwwwwsso.', '..oooooooooo..'],
];
function dough(frame: number): PixelCanvas {
  const c = createPixelCanvas(14, 5);
  stamp(c, 0, 0, DOUGH_ROWS[frame % DOUGH_ROWS.length] ?? [], DOUGH);
  return c;
}

/** One sack's shape: full at the foot, drawn in towards the neck. */
const inSack = (x: number, y: number, left: number, top: number): boolean => {
  if (y < top || y > 22) return false;
  const t = (y - top) / (22 - top);
  const half = 5.2 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * 1.8 - (t > 0.93 ? 0.9 : 0);
  return Math.abs(x + 0.5 - (left + 7)) <= half;
};

function sack(c: PixelCanvas, left: number, top: number): void {
  const cloth = PALETTE.fence;
  for (let y = top; y <= 22; y++) {
    for (let x = left - 1; x < left + 16; x++) {
      if (!inSack(x, y, left, top)) continue;
      const across = (x + 0.5 - (left + 7)) / 7;
      const fold = (x - left === 4 && y > 15) || (x - left === 10 && y < top + 5);
      const tone = across > 0.62 || y > 21 ? cloth.dark : fold ? cloth.base : across < -0.6 ? cloth.highlight : across > 0.25 ? cloth.base : cloth.light; // prettier-ignore
      setPixel(c, x, y, tone);
    }
  }
  // An ear of wheat printed on it.
  // prettier-ignore
  stamp(c, left + 4, top + 5, ['..w..', 'w.w.w', '.www.', 'w.w.w', '.www.', '..w..', '..w..'], {
    w: PALETTE.gold.dark,
  });
}

/** 32×24 over 2×1: a full sack tied at the neck, and an open one with a scoop in it. */
function flourSacks(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const cloth = PALETTE.fence;
  sack(c, 1, 5);
  fillRect(c, 4, 1, 8, 2, cloth.light);
  fillRect(c, 10, 1, 2, 2, cloth.base);
  fillRect(c, 5, 3, 6, 2, hexToRgba('#b8434a'));
  fillRect(c, 5, 3, 6, 1, hexToRgba('#d97a6c'));
  dab(c, [[11, 5], [12, 6]], hexToRgba('#b8434a')); // prettier-ignore
  sack(c, 16, 8);
  // Its rolled rim, flour heaped over the brim, the scoop stuck in it.
  fillRect(c, 24, 1, 2, 6, ROOM.oak.light);
  fillRect(c, 25, 1, 1, 6, ROOM.oak.dark);
  fillShape(c, (x, y) => y < 8 && insideEllipse(x, y, 23, 8, 5, 3.4), FLOUR.base);
  for (const x of [25, 26]) setPixel(c, x, 7, FLOUR.shade);
  fillRect(c, 17, 7, 12, 2, cloth.highlight);
  fillRect(c, 17, 8, 12, 1, cloth.base);
  rimAround(c);
  return c;
}

/** Whole, bitten, the last mouthful: columns bitten off its right side. */
export const BUN_FRAME_COUNT = 3;
const BITTEN_PX = [0, 2, 3] as const;
/** 14×7: a board in the baker's hands, with dough or with bread on it. */
function tray(baked: boolean): PixelCanvas {
  const c = createPixelCanvas(14, 7);
  fillRect(c, 0, 4, 14, 3, ROOM.oak.outline);
  fillRect(c, 1, 5, 12, 1, ROOM.oak.light);
  setPixel(c, 1, 5, ROOM.oak.highlight);
  for (const x of [0, 5, 9]) {
    if (baked) stamp(c, x, 1, BREADS.bun, BREAD_COLOURS);
    else {
      stamp(c, x, 1, ['.ooo.', 'ohhwo', 'owwso', '.ooo.'], DOUGH);
    }
  }
  return c;
}

function bun(frame: number): PixelCanvas {
  const c = createPixelCanvas(5, 4);
  const left = 5 - (BITTEN_PX[frame] ?? 0);
  stamp(
    c,
    0,
    0,
    BREADS.bun.map((row) => row.slice(0, left)),
    BREAD_COLOURS,
  );
  return c;
}

export function paintBakerySprites(): SpriteSource[] {
  const frames = (count: number, paint: (frame: number) => PixelCanvas): PixelCanvas[] =>
    Array.from({ length: count }, (_, frame) => paint(frame));
  return [
    { key: BAKERY_KEYS.oven, frames: frames(OVEN_FRAME_COUNT, paintOven) },
    { key: 'oven_hearth', frames: [paintOvenHearth()] },
    { key: 'dough_table', frames: [doughTable()] },
    { key: 'flour_sacks', frames: [flourSacks()] },
    { key: BAKERY_KEYS.dough, frames: frames(DOUGH_FRAME_COUNT, dough) },
    { key: BAKERY_KEYS.doughTray, frames: [tray(false)] },
    { key: BAKERY_KEYS.breadTray, frames: [tray(true)] },
    { key: BAKERY_KEYS.bun, frames: frames(BUN_FRAME_COUNT, bun) },
    { key: BAKERY_KEYS.glow, frames: [paintOvenGlow()] },
  ];
}
