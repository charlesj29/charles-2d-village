// Inside the bakery, the shop half: the tall shelves of bread, a basket of baguettes, the counter with
// its glass front full of cakes, the chalkboard and the copper pans on the wall.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { BREAD_COLOURS, BREADS, type Bread } from './bakeryBreads';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';

const O = PALETTE.wall.outline;
const WOOD = PALETTE.dock;
const SHADE = hexToRgba('#2a180c');
const CLOTH = { red: PALETTE.quilt.base, white: PALETTE.paper.base } as const;
/** (Not the window glass: that would light up at night like a house's windows.) */
const CASE = {
  back: hexToRgba('#4a2c22'),
  glint: hexToRgba('#c4e2ea'),
  edge: hexToRgba('#7fa6b4'),
} as const;
/** Where the warm loaves stand on the counter (px from its sprite's left and top): they steam. */
export const COUNTER_LOAVES = { xs: [7, 16], top: 4 } as const;

const put = (c: PixelCanvas, bread: Bread, x: number, foot: number): void =>
  stamp(c, x, foot - BREADS[bread].length, BREADS[bread], BREAD_COLOURS);

/** A red and white checked cloth hanging over an edge, scalloped below. */
function gingham(c: PixelCanvas, x: number, y: number, width: number): void {
  for (let dx = 0; dx < width; dx++) {
    const red = Math.floor(dx / 3) % 2 === 0;
    setPixel(c, x + dx, y, red ? CLOTH.red : CLOTH.white);
    setPixel(c, x + dx, y + 1, red ? CLOTH.white : CLOTH.red);
    if (dx % 3 === 1) setPixel(c, x + dx, y + 2, red ? CLOTH.red : CLOTH.white);
  }
}

/** The carved board along the top of the shelves. */
const SHELF_CREST = 7;

/** 48×47 over 3×1: three shelves of bread, cloths along the boards, an ear of wheat carved on top. */
function breadShelf(): PixelCanvas {
  const c = createPixelCanvas(48, SHELF_CREST + 40);
  fillRect(c, 0, 1, 48, SHELF_CREST + 39, O);
  fillRect(c, 14, 0, 20, 1, O);
  fillRect(c, 1, 2, 46, SHELF_CREST + 37, WOOD.base);
  fillRect(c, 15, 1, 18, 1, WOOD.light);
  fillRect(c, 1, 2, 46, 1, WOOD.light);
  fillRect(c, 1, 2, 1, SHELF_CREST + 37, WOOD.light);
  fillRect(c, 1, SHELF_CREST, 46, 1, WOOD.dark);
  // prettier-ignore
  stamp(c, 17, 3, ['..g..g..g..g..', 'g..gg.gg.gg.gg', '..g..g..g..g..'], { g: PALETTE.gold.base });
  const rows: readonly (readonly [floor: number, breads: readonly (readonly [Bread, number])[]])[] =
    [
      [
        13,
        [
          ['round', 4],
          ['round', 14],
          ['tin', 25],
          ['tin', 35],
        ],
      ],
      [
        25,
        [
          ['croissant', 4],
          ['croissant', 13],
          ['bun', 23],
          ['bun', 28],
          ['round', 35],
        ],
      ],
      [
        37,
        [
          ['tin', 4],
          ['tin', 13],
          ['pie', 23],
          ['pie', 34],
        ],
      ],
    ];
  for (const [shelf, breads] of rows) {
    const floor = SHELF_CREST + shelf;
    fillRect(c, 2, floor - 10, 44, 10, PALETTE.bark.outline);
    fillRect(c, 2, floor - 10, 44, 2, SHADE);
    for (const [bread, x] of breads) put(c, bread, x, floor);
    fillRect(c, 1, floor, 46, 1, WOOD.light);
    if (shelf < 37) gingham(c, 3, floor, 42);
  }
  return c;
}

/** 16×28 over 1×1: baguettes standing in a wicker basket. */
function baguetteBasket(): PixelCanvas {
  const c = createPixelCanvas(16, 28);
  for (const [x, foot] of [
    [6, 15],
    [2, 17],
    [10, 17],
    [6, 19],
  ] as const) {
    put(c, 'baguette', x, foot);
  }
  const wicker = PALETTE.thatch;
  fillRect(c, 1, 14, 14, 13, O);
  fillRect(c, 2, 27, 12, 1, O);
  for (let y = 15; y < 27; y++) {
    for (let x = 2; x < 14; x++) {
      const over = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
      setPixel(c, x, y, over ? wicker.light : wicker.dark);
    }
  }
  fillRect(c, 0, 13, 16, 3, O);
  fillRect(c, 1, 14, 14, 1, wicker.highlight);
  return c;
}

/** 64×32 over 4×1: the counter: loaves and a cake on top, more cakes behind the glass below. */
function counter(): PixelCanvas {
  const c = createPixelCanvas(64, 32);
  const top = 8;
  fillRect(c, 0, top, 64, 24, O);
  fillRect(c, 1, top + 1, 62, 4, WOOD.light);
  fillRect(c, 1, top + 1, 62, 1, WOOD.highlight);
  fillRect(c, 1, top + 5, 62, 1, WOOD.dark);
  fillRect(c, 1, top + 6, 62, 17, WOOD.base);
  fillRect(c, 1, 29, 62, 2, WOOD.dark); // the plinth
  // The glass front, in two panes.
  for (const left of [3, 33]) {
    fillRect(c, left, 14, 28, 14, O);
    fillRect(c, left + 1, 15, 26, 12, CASE.back);
    fillRect(c, left + 1, 26, 26, 1, CLOTH.white);
  }
  put(c, 'cake', 4, 26);
  put(c, 'tart', 16, 26);
  put(c, 'tart', 23, 26);
  put(c, 'pie', 35, 26);
  put(c, 'croissant', 46, 26);
  put(c, 'bun', 54, 26);
  for (const left of [3, 33]) {
    fillRect(c, left + 1, 15, 26, 1, CASE.edge);
    for (let i = 0; i < 4; i++) {
      setPixel(c, left + 5 - i, 16 + i, CASE.glint);
      setPixel(c, left + 26 - i, 20 + i, CASE.glint);
    }
  }
  // On top: warm loaves on a board, the bell, and a cake on its stand.
  fillRect(c, 4, top, 24, 3, O);
  fillRect(c, 5, top + 1, 22, 1, PALETTE.heartwood.light);
  put(c, 'round', COUNTER_LOAVES.xs[0] - 2, top + 1);
  put(c, 'round', COUNTER_LOAVES.xs[1] - 1, top + 1);
  const gold = PALETTE.gold;
  fillRect(c, 34, 5, 6, 5, O);
  fillRect(c, 35, 6, 4, 3, gold.base);
  setPixel(c, 35, 6, gold.highlight);
  fillRect(c, 36, 4, 2, 1, O);
  put(c, 'cake', 47, top + 1);
  fillRect(c, 46, top + 1, 14, 2, O);
  fillRect(c, 47, top + 1, 12, 1, CLOTH.white);
  return c;
}

/** 32×32 over the 2×1 wall tiles: a chalkboard: a loaf, the day's prices, a little heart. */
function menuBoard(): PixelCanvas {
  const c = createPixelCanvas(32, 32);
  const chalk = PALETTE.paper;
  fillRect(c, 1, 3, 30, 23, O);
  fillRect(c, 2, 4, 28, 21, WOOD.light);
  fillRect(c, 3, 24, 26, 1, WOOD.dark);
  fillRect(c, 3, 5, 26, 18, O);
  fillRect(c, 4, 6, 24, 16, hexToRgba('#33463e'));
  // prettier-ignore
  stamp(c, 6, 8, ['.www.', 'w.w.w', 'w...w', 'wwwww'], { w: chalk.base });
  stamp(c, 14, 9, ['ww.www.w.ww'], { w: chalk.base });
  stamp(c, 14, 11, ['wwwww.ww'], { w: chalk.line });
  for (const [y, length] of [
    [15, 9],
    [18, 12],
  ] as const) {
    for (let x = 0; x < length; x++) if (x % 4 !== 3) setPixel(c, 6 + x, y, chalk.line);
    fillRect(c, 21, y, 2, 1, PALETTE.gold.light);
  }
  // prettier-ignore
  stamp(c, 23, 15, ['r.r', 'rrr', '.r.'], { r: PALETTE.mailbox.light });
  return c;
}

/** 32×28 over the 2×1 wall tiles: copper pans and a whisk hung from a rail. */
function copperPans(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  fillRect(c, 0, 4, 32, 3, O);
  fillRect(c, 1, 5, 30, 1, WOOD.light);
  const copper = PALETTE.terracotta;
  const pan = (cx: number, r: number, drop: number): void => {
    fillRect(c, cx - 1, 7, 2, drop, O);
    const cy = 7 + drop + r - 1;
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, r, r), copper.base, O);
    fillShape(c, (x, y) => insideEllipse(x, y, cx - 1, cy - 1, r - 2.4, r - 2.4), copper.light);
    setPixel(c, cx - 2, cy - 2, copper.highlight);
  };
  pan(6, 5, 4);
  pan(18, 4, 3);
  // The whisk.
  fillRect(c, 26, 7, 2, 6, O);
  // prettier-ignore
  stamp(c, 24, 12, ['.gggg.', 'g.gg.g', 'g.gg.g', 'g.gg.g', '.gggg.', '..gg..'], { g: PALETTE.rock.light });
  return c;
}

export function paintBakeryShopSprites(): SpriteSource[] {
  return [
    { key: 'bread_shelf', frames: [breadShelf()] },
    { key: 'baguette_basket', frames: [baguetteBasket()] },
    { key: 'bakery_counter', frames: [counter()] },
    { key: 'menu_board', frames: [menuBoard()] },
    { key: 'copper_pans', frames: [copperPans()] },
  ];
}
