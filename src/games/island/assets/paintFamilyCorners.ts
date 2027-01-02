// Inside the kid's family's house, out in the room: the table with its cake, the guitar and the rods, the
// crayons, and the toys Bruno makes (from a block of wood to the finished thing) with the box they live on.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { TOY_STEPS, TOYS, type Toy } from '../core/content/familyHouse';
import { FARM } from './farmTones';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { dab, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf } = ROOM;
const { blue, tomato, straw, onion } = FARM;
const BRASS = PALETTE.gold;
const PINE = PALETTE.heartwood;

export const toyKey = (toy: Toy): string => `toy_${toy}`;
/** One frame for each step: the block, sawn out, painted, finished. */
export const TOY_FRAMES = TOY_STEPS + 1;
/** Where the toys stand on the lid of the box (their lefts and their foot, from its top-left). */
export const TOY_BOX_AT = { lefts: [1, 11, 21], foot: 11 } as const;

/** 48×24 over 3×1: an oak table for five or six, three mugs that don't match, a jug and a cake. */
function table(): PixelCanvas {
  const c = createPixelCanvas(48, 24);
  const rng = rngFor('family table');
  for (const x of [4, 41]) upright(c, x, 14, 3, 9, oak, rng);
  for (let i = 0; i < 3; i++) board(c, 1, 4 + i * 3, 46, 3, oak, rng);
  fillRect(c, 1, 13, 46, 2, oak.dark);
  // A striped runner down the middle, over the front edge.
  for (let x = 16; x < 33; x++) {
    const stripe = x % 5 === 2 ? linen.light : blue.light;
    for (let y = 4; y < 16; y++) setPixel(c, x, y, y >= 13 ? lit(stripe, 0.86) : stripe);
  }
  for (let x = 16; x < 33; x += 2) setPixel(c, x, 16, blue.base);
  // The cake on its plate, one slice gone.
  fillShape(c, (x, y) => insideEllipse(x, y, 24.5, 9.5, 7, 2.6), linen.highlight);
  // prettier-ignore
  stamp(c, 20, 1, ['..r..r...', '.wwwwww..', 'wwwwwwww.', 'bwbbwbbcc', 'bbbbbbbcc', 'wwwwwwwcw', 'bbbbbbbcc'], {
    r: tomato.base, w: linen.highlight, b: walnut.light, c: onion.light,
  });
  // The mugs, and the jug.
  for (const [x, y, ramp] of [
    [4, 7, tomato],
    [10, 4, blue],
    [41, 7, straw],
  ] as const) {
    // prettier-ignore
    vessel(c, x, y, 4, 4, ramp);
    fillRect(c, x + 1, y, 2, 1, walnut.dark);
    setPixel(c, x + 4, y + 1, ramp.dark);
  }
  vessel(c, 34, 2, 5, 7, linen);
  fillRect(c, 34, 4, 5, 1, blue.base);
  setPixel(c, 39, 4, linen.dark);
  setPixel(c, 39, 5, linen.dark);
  rimAround(c);
  return c;
}

/** 16×32: a guitar on its stand. */
function guitar(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  const body = PALETTE.terracotta;
  const wood = (x: number, y: number): boolean =>
    insideEllipse(x, y, 8, 23, 5.6, 5.2) || insideEllipse(x, y, 8, 16.5, 4.2, 4);
  fillShape(c, wood, body.light);
  for (let y = 12; y < 30; y++) {
    for (let x = 0; x < 16; x++) {
      if (wood(x, y) && !wood(x + 2, y)) setPixel(c, x, y, body.base);
      if (wood(x, y) && !wood(x - 1, y)) setPixel(c, x, y, body.highlight);
    }
  }
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 19.5, 2, 2), walnut.outline);
  fillRect(c, 5, 25, 6, 1, walnut.dark);
  fillRect(c, 7, 4, 2, 14, walnut.base);
  for (let y = 6; y < 17; y += 3) setPixel(c, 8, y, BRASS.light);
  fillRect(c, 7, 17, 1, 8, linen.light);
  fillRect(c, 6, 1, 4, 4, walnut.light);
  dab(c, [[5, 1], [5, 3], [10, 1], [10, 3]], BRASS.light); // prettier-ignore
  // The stand's feet, and a ribbon tied to the neck.
  dab(c, [[3, 29], [2, 30], [1, 30], [12, 29], [13, 30], [14, 30]], oak.dark); // prettier-ignore
  fillRect(c, 4, 28, 8, 1, oak.base);
  // prettier-ignore
  stamp(c, 9, 7, ['r.r', '.rr', '.rr', '..r'], { r: tomato.base });
  rimAround(c);
  return c;
}

/** 16×42: two rods and a net in an umbrella stand, and a straw hat on top. */
function rods(): PixelCanvas {
  const c = createPixelCanvas(16, 42);
  // (Each stands up straight, then leans at the very top where the line pulls it over.)
  for (const [x, top, side] of [
    [4, 1, -1],
    [8, 4, 1],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, top + 3, 1, 27 - top, PINE.light);
    dab(c, [[x + side, top + 2], [x + side, top + 1], [x + side * 2, top]], PINE.highlight); // prettier-ignore
    dab(c, [[x, 9], [x, 15], [x, 21]], tomato.base); // prettier-ignore
    fillRect(c, x + 1, 23, 1, 2, PALETTE.charcoal.light);
  }
  // The landing net: a hoop on a stick.
  fillRect(c, 12, 18, 1, 12, oak.base);
  // prettier-ignore
  stamp(c, 10, 10, ['.ooo.', 'on.no', 'o.n.o', 'on.no', 'o.n.o', '.ono.', '..o..', '..o..'], {
    o: oak.light, n: linen.base,
  });
  const rng = rngFor('rod stand');
  for (let i = 0; i < 4; i++) upright(c, 2 + i * 3, 28, 3, 12, oak, rng);
  for (const y of [30, 37]) {
    fillRect(c, 2, y, 12, 1, PALETTE.charcoal.light);
    setPixel(c, 3, y, PALETTE.charcoal.highlight);
  }
  // Somebody's hat, hung on the edge.
  // prettier-ignore
  stamp(c, 0, 24, ['..lll..', '.lhllb.', '.rrrrr.', 'lhllbbb', '.bbbbb.'], {
    l: straw.light, h: straw.highlight, b: straw.base, r: tomato.base,
  });
  rimAround(c);
  return c;
}

/** 16×12: a small red stool. */
function stool(): PixelCanvas {
  const c = createPixelCanvas(16, 12);
  for (const x of [4, 10]) {
    fillRect(c, x, 5, 2, 6, PINE.light);
    fillRect(c, x + 1, 5, 1, 6, PINE.dark);
  }
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 4, 5.4, 2.8), tomato.base);
  dab(c, [[5, 3], [6, 2], [7, 2], [8, 2]], tomato.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

const WAX: readonly Rgba[] = ['#e0574a', '#4f84cc', '#f2c23a', '#5cab4c', '#a070c0'].map((h) =>
  hexToRgba(h),
);

/** 32×18 over 2×1: a low table, a picture half done and crayons everywhere. */
function drawingTable(): PixelCanvas {
  const c = createPixelCanvas(32, 18);
  const rng = rngFor('drawing table');
  for (const x of [3, 26]) upright(c, x, 11, 3, 6, PINE, rng);
  for (let i = 0; i < 3; i++) board(c, 1, 2 + i * 3, 30, 3, PINE, rng);
  fillRect(c, 1, 11, 30, 1, PINE.dark);
  // The picture: a green hill, a sun, and something brown with four legs.
  fillRect(c, 7, 3, 12, 7, hexToRgba('#fffdf4'));
  // prettier-ignore
  stamp(c, 7, 3, ['.........yy.', '..n.......y.', '..nnnn......', '..n..n......', 'gggggg......', '............'], {
    y: WAX[2] ?? BRASS.light, n: hexToRgba('#9a6436'), g: WAX[3] ?? leaf.light,
  });
  fillRect(c, 7, 9, 12, 1, linen.base);
  // Crayons, a mug of them and some loose; half a biscuit.
  vessel(c, 24, 4, 5, 5, blue);
  WAX.slice(0, 4).forEach((wax, i) => fillRect(c, 24 + i, 1 + (i % 2), 1, 3, wax));
  WAX.forEach((wax, i) =>
    fillRect(c, [3, 20, 4, 21, 2][i] ?? 3, [4, 8, 7, 4, 9][i] ?? 4, 3, 1, wax),
  );
  // prettier-ignore
  stamp(c, 20, 5, ['bb.', 'bkb'], { b: onion.light, k: walnut.light });
  rimAround(c);
  return c;
}

/** 32×26 over 2×1: a blue chest with a star on it; clear above, where the toys stand. */
function toyBox(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const rng = rngFor('toy box');
  for (let i = 0; i < 2; i++) board(c, 2, 14 + i * 5, 28, 5, blue, rng);
  for (const x of [2, 27]) fillRect(c, x, 14, 3, 10, blue.dark);
  for (const x of [2, 27]) fillRect(c, x, 14, 1, 10, blue.light);
  board(c, 1, 9, 30, 3, PINE, rng);
  fillRect(c, 1, 12, 30, 2, PINE.dark);
  // prettier-ignore
  stamp(c, 12, 15, ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', '.y...y.'], { y: BRASS.light });
  dab(c, [[7, 17], [8, 19], [22, 17], [23, 20], [6, 21]], blue.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

const TOY_ROWS: Readonly<Record<Toy, readonly (readonly string[])[]>> = {
  // prettier-ignore
  duck: [
    ['..........', '..........', '.hhhhhhhh.', '.wwwwkkww.', '.wwwkwwkw.', '.wkkwwwkw.', '.wkkkkkkw.', '.wwwwwwww.', '.dddddddd.'],
    ['.....hhh..', '....hwwww.', '....wwwwww', 'h...wwww..', 'whhhwwww..', 'wwwwwwww..', '.wwwwwww..', '..dddddd..', '..........'],
    ['.....YYY..', '....Yykyy.', '....yyyyoo', 'Y...yyyy..', 'yYYYyyyy..', 'yyGGGyyy..', '.yyGGyyy..', '..tttttt..', '..........'],
    ['.....YYY..', '....Yykyy.', '....yyyyoo', 'Y...yyyy..', 'yYYYyyyy..', 'yyGGGyyy..', '.yyyyyyy..', '.rr.tt.rr.', '.rr....rr.'],
  ],
  // prettier-ignore
  boat: [
    ['..........', '..........', '.hhhhhhhh.', '.wwwkwwww.', '.wwwkkwww.', '.wwwkwkww.', '.wkkkkkkw.', '.wwwwwwww.', '.dddddddd.'],
    ['..........', '..........', '..........', '..........', '..........', '....hh....', 'hwwwwwwwwh', '.wwwwwwww.', '..dddddd..'],
    ['..........', '..........', '..........', '..........', '..........', '....hh....', 'RrrrrrrrrR', '.llllllll.', '..rrrrrr..'],
    ['.....wF...', '....Sws...', '...SSwss..', '..SSSwsss.', '.SSSSwssss', '.....w....', 'RrrrrrrrrR', '.llllllll.', '..rrrrrr..'],
  ],
  // prettier-ignore
  train: [
    ['..........', '..........', '.hhhhhhhh.', '.wwkkkwww.', '.wwkwkwkw.', '.wwkkkkkw.', '.wwkwwwkw.', '.wwwwwwww.', '.dddddddd.'],
    ['..........', '..........', 'hhhh......', 'wwww......', 'wwww.hhhh.', 'wwwwwwwwww', 'wwwwwwwwww', 'dddddddddd', '..........'],
    ['..........', '..........', 'bbbb......', 'BllB......', 'BllB.GGGG.', 'BBBBGggggg', 'BBBBGggggg', 'tttttttttt', '..........'],
    ['......kkk.', '.......k..', 'bbbb...k..', 'BllB...k..', 'BllB.GGGG.', 'BBBBGggggg', 'BBBBGggggr', 'ryyrrrtryy', '.yy.yy..yy'],
  ],
};
const TOY_INKS: Readonly<Record<string, Rgba>> = {
  w: PINE.base,
  h: PINE.highlight,
  d: PINE.dark,
  k: walnut.dark,
  t: PINE.dark,
  Y: hexToRgba('#fbe27a'),
  y: hexToRgba('#f2c23a'),
  o: hexToRgba('#ec7426'),
  G: leaf.light,
  g: leaf.base,
  r: tomato.base,
  R: tomato.light,
  l: linen.light,
  S: linen.highlight,
  s: linen.base,
  F: tomato.base,
  b: blue.light,
  B: blue.base,
};

/** 12×11: a toy, one step further in each frame (a clear pixel round it for its outline). */
function toy(rows: readonly string[]): PixelCanvas {
  const c = createPixelCanvas(12, 11);
  stamp(c, 1, 1, rows, TOY_INKS);
  rimAround(c);
  return c;
}

export function paintFamilyCornerSprites(): SpriteSource[] {
  return [
    { key: 'family_table', frames: [table()] },
    { key: 'house_guitar', frames: [guitar()] },
    { key: 'rod_stand', frames: [rods()] },
    { key: 'small_stool', frames: [stool()] },
    { key: 'drawing_table', frames: [drawingTable()] },
    { key: 'toy_box', frames: [toyBox()] },
    ...TOYS.map((kind) => ({ key: toyKey(kind), frames: TOY_ROWS[kind].map(toy) })),
  ];
}
