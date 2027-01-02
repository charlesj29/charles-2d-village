// Inside the tea house, Hana's side of it: the clay stove with the iron kettle, the shelf of tea tins and
// the counter she stands behind. (Where the guests sit is in paintTeaCorner.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, iron, linen, clay, glaze, leaf } = ROOM;
const JADE = PALETTE.jade;
const BRASS = PALETTE.gold;
/** The stove's warm grey clay. */
const STOVE = {
  dark: hexToRgba('#8a7468'),
  base: hexToRgba('#b09a8a'),
  light: hexToRgba('#cdbaa8'),
  highlight: hexToRgba('#e4d5c4'),
} as const;

/** The round iron kettle, its handle over the top and the spout to the right: 15×13. */
function kettle(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '....kkkkk......',
    '...k.....k.....',
    '..k.......k....',
    '..k..gGg..k..b.',
    '..k.ihhbb.k.bd.',
    '...ihhbbbdkbd..',
    '..ihhbbbbbdbd..',
    '.ihhbbbbbbbdd..',
    '.ihbbbbbbbbd...',
    '.ibbbbbbbbbd...',
    '..ddbbbbbdd....',
    '...ddddddd.....',
  ], { k: iron.dark, i: iron.light, h: iron.highlight, b: iron.base, d: iron.dark, g: BRASS.light, G: BRASS.base });
}

/** 32×38 over 2×1: a plastered clay stove, its little door aglow, the kettle on top. */
function stove(): PixelCanvas {
  const c = createPixelCanvas(32, 38);
  const rng = rngFor('tea stove');
  const inside = (x: number, y: number): boolean =>
    x >= 2 && x < 30 && y >= 13 && y < 36 && !((x < 4 || x > 27) && y < 15);
  fillShape(c, inside, STOVE.base);
  fillRect(c, 2, 15, 2, 20, STOVE.light);
  fillRect(c, 26, 15, 4, 20, STOVE.dark);
  fillRect(c, 24, 15, 2, 20, lit(STOVE.base, 0.92));
  // The warm flat top, and a hole in it for the kettle.
  fillRect(c, 3, 13, 26, 3, STOVE.light);
  fillRect(c, 4, 13, 24, 1, STOVE.highlight);
  fillRect(c, 2, 16, 28, 1, STOVE.dark);
  for (let i = 0; i < 9; i++) setPixel(c, rng.int(5, 23), rng.int(18, 33), STOVE.light);
  // The fire's arch.
  const arch = (grow: number) => (x: number, y: number) =>
    y < 33 && y >= 21 - grow && insideEllipse(x, Math.min(y, 27), 14, 27, 6 + grow, 6 + grow);
  fillShape(c, arch(1.4), STOVE.dark);
  fillShape(c, arch(0), INSIDE.soot);
  fillRect(c, 9, 31, 10, 2, walnut.dark);
  fillRect(c, 10, 31, 4, 1, walnut.light);
  // prettier-ignore
  stamp(c, 10, 25, ['...m....', '..mm.m..', '.mmbmm..', 'dmbbbmd.', 'dmbbmmd.', '.dddddd.'], {
    d: PALETTE.fire.deep, m: PALETTE.fire.mid, b: PALETTE.fire.bright,
  });
  fillRect(c, 2, 34, 28, 2, STOVE.dark);
  rimAround(c);
  kettle(c, 7, 2);
  // A teapot kept warm beside it.
  // prettier-ignore
  stamp(c, 22, 9, ['..g..', '.hjj.', 'hjjjd', '.jjd.'], { g: JADE.highlight, h: JADE.highlight, j: JADE.light, d: JADE.dark });
  return c;
}

const TINS: readonly Rgba[] = [
  JADE.base,
  hexToRgba('#c8663a'),
  hexToRgba('#d8a84a'),
  hexToRgba('#4f6fa0'),
  hexToRgba('#a8485a'),
  JADE.light,
];

/** A round tin with a lid and a paper label: 6×9, standing on `foot`. */
function tin(c: PixelCanvas, x: number, foot: number, colour: Rgba, tall: boolean): void {
  const height = tall ? 9 : 7;
  const top = foot - height;
  fillRect(c, x, top + 2, 6, height - 2, colour);
  fillRect(c, x, top + 2, 1, height - 2, lit(colour, 1.35));
  fillRect(c, x + 5, top + 2, 1, height - 2, lit(colour, 0.65));
  fillRect(c, x, top, 6, 2, lit(colour, 0.8));
  fillRect(c, x + 1, top, 3, 1, lit(colour, 1.45));
  fillRect(c, x + 1, foot - 4, 4, 2, linen.light);
  setPixel(c, x + 2, foot - 3, linen.outline);
  setPixel(c, x + 3, foot - 4, linen.outline);
}

/** 48×44 over 3×1: tins of tea, drawers of leaves, cups and pots against the wall. */
function shelf(): PixelCanvas {
  const c = createPixelCanvas(48, 44);
  const rng = rngFor('tea shelf');
  fillRect(c, 1, 2, 46, 41, INSIDE.case);
  for (const x of [1, 44]) upright(c, x, 2, 3, 41, walnut, rng);
  TINS.forEach((colour, i) => tin(c, 5 + i * 6.5 - ((i * 6.5) % 1), 14, colour, i % 2 === 0));
  // Cups in a row, a round pot, a stack of saucers and a sprig in a vase.
  for (const [x, ramp] of [
    [6, glaze],
    [12, JADE],
    [36, glaze],
  ] as const) {
    vessel(c, x, 21, 4, 4, ramp);
    fillRect(c, x, 21, 4, 1, linen.highlight);
  }
  // prettier-ignore
  stamp(c, 18, 17, ['....g.....', '..hccc....', '.hccccc..c', 'hcccccccc.', 'hccccccdd.', '.ccccccd..', '..ccddd...', '...ddd....'], {
    g: clay.highlight, h: clay.highlight, c: clay.base, d: clay.dark,
  });
  for (let i = 0; i < 4; i++) {
    fillRect(c, 29, 24 - i, 6, 1, i % 2 === 0 ? linen.base : linen.highlight);
  }
  board(c, 4, 14, 40, 2, walnut, rng);
  board(c, 4, 25, 40, 2, walnut, rng);
  fillRect(c, 4, 16, 40, 1, lit(INSIDE.case, 0.6));
  // Two rows of little drawers, a brass knob on each.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 8;
      const y = 27 + row * 7;
      fillRect(c, x, y, 8, 7, walnut.outline);
      fillRect(c, x + 1, y + 1, 6, 5, oak.base);
      fillRect(c, x + 1, y + 1, 6, 1, oak.light);
      fillRect(c, x + 1, y + 5, 6, 1, oak.dark);
      setPixel(c, x + 4, y + 3, BRASS.light);
      setPixel(c, x + 3, y + 3, BRASS.highlight);
    }
  }
  board(c, 1, 41, 46, 2, walnut, rng);
  board(c, 1, 1, 46, 3, walnut, rng);
  fillRect(c, 2, 1, 44, 1, walnut.highlight);
  rimAround(c);
  return c;
}

/** 64×30 over 4×1: her counter: jade panels under a pale top, a tray set for tea, a vase, a tea whisk. */
function counter(): PixelCanvas {
  const c = createPixelCanvas(64, 30);
  const rng = rngFor('tea counter');
  fillRect(c, 2, 14, 60, 15, walnut.base);
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 14;
    fillRect(c, x, 16, 12, 10, walnut.outline);
    fillRect(c, x + 1, 17, 10, 8, JADE.base);
    fillRect(c, x + 1, 17, 10, 1, JADE.light);
    fillRect(c, x + 1, 24, 10, 1, JADE.dark);
    // Waves, as on the curtain at the door.
    // prettier-ignore
    stamp(c, x + 2, 19, ['..hh....', '.h..h.hh', 'h....h..'], { h: JADE.highlight });
  }
  for (const x of [2, 60]) upright(c, x, 14, 2, 15, walnut, rng);
  fillRect(c, 2, 27, 60, 2, walnut.dark);
  board(c, 1, 7, 62, 3, PALETTE.heartwood, rng);
  board(c, 1, 9, 62, 3, PALETTE.heartwood, rng);
  fillRect(c, 1, 12, 62, 1, PALETTE.heartwood.dark);
  fillRect(c, 1, 13, 62, 1, walnut.outline);
  // The vase, with a branch of blossom in it.
  vessel(c, 6, 4, 4, 5, JADE);
  // The tray: a pot and two cups.
  fillRect(c, 24, 9, 18, 2, walnut.base);
  fillRect(c, 24, 9, 18, 1, walnut.light);
  // prettier-ignore
  stamp(c, 29, 3, ['...g...', '.hccd..', 'hccccdc', 'hcccdc.', 'ccccd..', '.cdd...'], {
    g: clay.highlight, h: clay.highlight, c: clay.base, d: clay.dark,
  });
  for (const x of [25, 37]) {
    vessel(c, x, 6, 3, 3, glaze);
    fillRect(c, x, 6, 3, 1, linen.highlight);
  }
  // A bowl of powdered tea with the whisk stood in it.
  // prettier-ignore
  stamp(c, 50, 3, ['...o...', '...l...', '..lol..', 'wgggggw', 'bwgggwb', '.bbbbb.'], {
    o: oak.dark, l: PALETTE.heartwood.light, w: linen.highlight, b: linen.dark, g: leaf.light,
  });
  rimAround(c);
  // prettier-ignore
  stamp(c, 3, 0, ['p......p.', '.p.b.pb..', '..bpbb...', '...b.....'], {
    p: hexToRgba('#f2a6bc'), b: walnut.light,
  });
  return c;
}

export function paintTeaRoomSprites(): SpriteSource[] {
  return [
    { key: 'tea_stove', frames: [stove()] },
    { key: 'tea_shelf', frames: [shelf()] },
    { key: 'tea_counter', frames: [counter()] },
  ];
}
