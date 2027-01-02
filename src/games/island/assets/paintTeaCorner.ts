// The guests' side of the tea house: the straw mats with a low table and two cushions on each, the paper
// screen and lamp, the scroll and the bonsai on its stand; and the cups, a different tea every season.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import type { Season } from '../core/systems/seasons';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { dab, lit, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf, glaze } = ROOM;
const JADE = PALETTE.jade;
const STRAW = {
  dark: hexToRgba('#a3a468'),
  base: hexToRgba('#c3c184'),
  light: hexToRgba('#d5d29a'),
} as const;

/** A cup of the season's tea: full, half gone, empty. */
export const teaCupKey = (season: Season): string => `tea_cup_${season}`;
export const TEA_CUP_FRAMES = { full: 0, half: 1, empty: 2 } as const;

/** 16×34: the lamp, a tall paper box in a dark frame, on a foot. */
function lamp(): PixelCanvas {
  const c = createPixelCanvas(16, 34);
  const rng = rngFor('paper lamp');
  fillRect(c, 3, 3, 10, 24, PALETTE.lampShade);
  for (const x of [3, 12]) upright(c, x, 2, 1, 30, walnut, rng);
  for (const y of [2, 10, 18, 26]) fillRect(c, 3, y, 10, 1, y === 2 ? walnut.light : walnut.base);
  fillRect(c, 7, 3, 1, 23, lit(PALETTE.lampShade, 0.86));
  board(c, 2, 27, 12, 2, walnut, rng);
  board(c, 2, 1, 12, 2, walnut, rng);
  rimAround(c);
  return c;
}

/** 16×28 on the wall: a painted scroll: a mountain over water, a red sun, a seal. */
function scroll(): PixelCanvas {
  const c = createPixelCanvas(16, 28);
  fillRect(c, 3, 3, 10, 21, JADE.base);
  fillRect(c, 3, 3, 1, 21, JADE.light);
  fillRect(c, 4, 5, 8, 17, linen.light);
  // prettier-ignore
  stamp(c, 4, 6, [
    '.....rr.',
    '.....rr.',
    '........',
    '...m....',
    '..mmm...',
    '.mmnmm..',
    'mmnnnmm.',
    'nnnnnnnn',
    '........',
    'w.ww..ww',
    '.ww.ww..',
    '........',
    '......s.',
  ], {
    r: hexToRgba('#e07a62'), m: hexToRgba('#7f9a98'), n: hexToRgba('#a9bdb6'), w: glaze.light,
    s: PALETTE.paper.seal,
  });
  for (const y of [1, 24]) {
    fillRect(c, 2, y, 12, 2, walnut.base);
    fillRect(c, 2, y, 12, 1, walnut.light);
    dab(c, [[1, y], [14, y], [1, y + 1], [14, y + 1]], PALETTE.gold.base); // prettier-ignore
  }
  rimAround(c);
  return c;
}

/** 48×32 over 3×1, under the windows: a folding paper screen, a crane and some reeds painted across it. */
function screen(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const rng = rngFor('paper screen');
  for (let i = 0; i < 3; i++) {
    const x = 1 + i * 15 + (i > 0 ? 1 : 0);
    // (It stands in a zigzag: every other leaf turns from the light.)
    const down = i % 2;
    const paper = i % 2 === 0 ? linen.light : linen.base;
    fillRect(c, x, 2 + down, 15, 28, paper);
    for (const at of [x, x + 14]) upright(c, at, 2 + down, 1, 28, walnut, rng);
    for (const y of [2, 10, 27]) fillRect(c, x, y + down, 15, 1, walnut.base);
    fillRect(c, x, 1 + down, 15, 1, walnut.light);
    fillRect(c, x, 28 + down, 15, 2, walnut.dark);
  }
  // The crane in the middle, reeds either side, a pale sun.
  const ink = { w: linen.highlight, k: hexToRgba('#4a4a58'), r: hexToRgba('#d85a4c'), g: linen.outline }; // prettier-ignore
  fillShape(c, (x, y) => insideEllipse(x, y, 9, 6.5, 2.6, 2.6), hexToRgba('#f0b89a'));
  // prettier-ignore
  stamp(c, 18, 13, [
    '..rk.........',
    '.gkww........',
    'g..ww........',
    '...gww.......',
    '....wwwwww...',
    '....gwwwwwwkk',
    '.....gwwwwkk.',
    '......ggkk...',
    '.......g.g...',
    '.......g.g...',
    '.......g.g...',
    '.......g..g..',
    '......gg..gg.',
  ], ink);
  for (const [x, top] of [
    [5, 17],
    [8, 14],
    [11, 18],
    [36, 16],
    [40, 14],
    [43, 17],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, top, 1, 27 - top, leaf.base);
    dab(
      c,
      [
        [x + 1, top + 3],
        [x - 1, top + 6],
      ],
      leaf.light,
    );
    fillRect(c, x, top - 3, 1, 3, oak.light);
  }
  rimAround(c);
  return c;
}

/** 16×32: a little old pine in a blue tray, on a stand. */
function bonsai(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  const rng = rngFor('bonsai');
  board(c, 1, 21, 14, 3, walnut, rng);
  for (const x of [2, 11]) upright(c, x, 24, 3, 7, walnut, rng);
  fillRect(c, 5, 27, 6, 1, walnut.dark);
  fillRect(c, 3, 17, 10, 4, glaze.base);
  fillRect(c, 2, 17, 12, 1, glaze.light);
  fillRect(c, 11, 18, 2, 3, glaze.dark);
  // Its bent trunk, and the clouds of needles.
  // prettier-ignore
  stamp(c, 5, 9, ['...bd..', '..bd...', '.bd....', '.bd....', '..bd...', '..bbd..', '.ggggg.', 'gGgGgGg'], {
    b: PALETTE.bark.light, d: PALETTE.bark.dark, g: leaf.light, G: leaf.base,
  });
  for (const [cx, cy, rx, ry] of [
    [10, 5, 4.6, 2.8],
    [4.5, 8, 3.6, 2.3],
    [12, 10, 2.8, 1.9],
  ] as const) {
    // prettier-ignore
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy + 0.8, rx, ry), PALETTE.pine.dark);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, rx, ry), PALETTE.pine.base);
    fillShape(c, (x, y) => insideEllipse(x, y, cx - 0.8, cy - 0.8, rx * 0.7, ry * 0.6), PALETTE.pine.light); // prettier-ignore
    setPixel(c, Math.round(cx - 2), Math.round(cy - 2), PALETTE.pine.highlight);
  }
  rimAround(c);
  return c;
}

/** 96×48, flat: three woven mats side by side, edged in jade. */
function mat(): PixelCanvas {
  const c = createPixelCanvas(96, 48);
  const rng = rngFor('straw mat');
  fillRect(c, 1, 2, 94, 44, STRAW.base);
  for (let y = 3; y < 45; y++) {
    for (let x = 2; x < 94; x++) {
      // Woven across: rows of short strokes, each a little out of step with the last.
      if (y % 2 === 0) setPixel(c, x, y, (x + y * 3) % 7 < 5 ? STRAW.light : STRAW.base);
      else if (rng.chance(0.07)) setPixel(c, x, y, STRAW.dark);
    }
  }
  for (const y of [1, 45]) {
    fillRect(c, 1, y, 94, 2, JADE.base);
    for (let x = 3; x < 94; x += 4) setPixel(c, x, y, JADE.highlight);
  }
  for (const x of [32, 63]) {
    fillRect(c, x, 3, 1, 42, JADE.dark);
    fillRect(c, x + 1, 3, 1, 42, JADE.base);
  }
  for (const x of [0, 95]) fillRect(c, x, 1, 1, 46, STRAW.dark);
  return c;
}

/** 32×17 over 2×1: a low table with curled feet (the cups are drawn over it). */
function table(): PixelCanvas {
  const c = createPixelCanvas(32, 17);
  const rng = rngFor('low tea table');
  for (const x of [3, 26]) {
    fillRect(c, x, 11, 3, 5, walnut.base);
    fillRect(c, x, 11, 1, 5, walnut.light);
  }
  setPixel(c, 2, 15, walnut.base);
  setPixel(c, 29, 15, walnut.dark);
  fillRect(c, 6, 11, 20, 1, walnut.dark);
  const top = (x: number, y: number): boolean =>
    y >= 1 && y < 9 && x >= 1 && x < 31 && !((x < 2 || x > 29) && (y < 2 || y > 7));
  fillShape(c, top, walnut.light);
  for (const y of [3, 5, 7]) {
    for (let x = rng.int(3, 6); x < 28; x += rng.int(6, 10)) fillRect(c, x, y, rng.int(2, 4), 1, walnut.base); // prettier-ignore
  }
  fillRect(c, 2, 1, 28, 1, walnut.highlight);
  fillRect(c, 1, 9, 30, 2, walnut.dark);
  fillRect(c, 1, 9, 30, 1, walnut.base);
  // A bamboo runner, and one flower in a tiny vase between the cups.
  fillRect(c, 13, 1, 6, 8, JADE.light);
  for (let y = 2; y < 9; y += 2) fillRect(c, 13, y, 6, 1, JADE.base);
  rimAround(c);
  // prettier-ignore
  stamp(c, 14, 0, ['.p..', 'pyp.', '.p..', '.g..', 'hjd.', '.jd.'], {
    p: hexToRgba('#f4b6c8'), y: PALETTE.gold.light, g: leaf.base, h: glaze.highlight, j: glaze.light,
    d: glaze.dark,
  });
  return c;
}

/** 16×13: a plump square cushion, tufted in the middle, a tassel at each corner. */
function cushion(): PixelCanvas {
  const c = createPixelCanvas(16, 13);
  const body = (x: number, y: number): boolean =>
    y >= 2 && y < 11 && x >= 2 && x < 14 && !((x < 3 || x > 12) && (y < 3 || y > 9));
  fillShape(c, body, JADE.base);
  fillShape(c, (x, y) => y < 8 && body(x, y), JADE.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 7, 4.5, 4.2, 1.8), JADE.highlight);
  fillRect(c, 2, 8, 12, 1, JADE.dark);
  fillRect(c, 7, 5, 2, 1, JADE.dark);
  dab(c, [[1, 2], [14, 2], [1, 10], [14, 10]], PALETTE.gold.light); // prettier-ignore
  rimAround(c);
  return c;
}

const TEAS: Readonly<Record<Season, { tea: string; light: string; on: string }>> = {
  spring: { tea: '#a8c25a', light: '#cfe08a', on: '#f8bccb' },
  summer: { tea: '#8fcf9a', light: '#c6eec4', on: '#3f9a52' },
  autumn: { tea: '#c8702c', light: '#eca04e', on: '#f6d8a0' },
  winter: { tea: '#a0562e', light: '#cf8450', on: '#f0a03c' },
};

/** 7×6: a cup without a handle, a blossom, a mint leaf, a pear slice or orange peel afloat in it. */
function cup(season: Season, frame: number): PixelCanvas {
  const c = createPixelCanvas(7, 6);
  const { tea, light, on } = TEAS[season];
  const rows =
    frame === TEA_CUP_FRAMES.full
      ? ['.wwwww.', 'wttntlw', 'hjtttjd', 'hjjjjjd', '.jjjjd.', '..ooo..']
      : frame === TEA_CUP_FRAMES.half
        ? ['.wwwww.', 'wssssSw', 'hjtttjd', 'hjjjjjd', '.jjjjd.', '..ooo..']
        : ['.wwwww.', 'wssssSw', 'hjsSsjd', 'hjjjjjd', '.jjjjd.', '..ooo..'];
  stamp(c, 0, 0, rows, {
    w: linen.highlight,
    s: linen.dark,
    S: linen.base,
    t: hexToRgba(tea),
    l: hexToRgba(light),
    n: hexToRgba(on),
    h: glaze.highlight,
    j: glaze.light,
    d: glaze.dark,
    o: glaze.outline,
  });
  return c;
}

export function paintTeaCornerSprites(): SpriteSource[] {
  return [
    { key: 'paper_lamp', frames: [lamp()] },
    { key: 'tea_scroll', frames: [scroll()] },
    { key: 'paper_screen', frames: [screen()] },
    { key: 'bonsai', frames: [bonsai()] },
    { key: 'tea_mat', frames: [mat()] },
    { key: 'low_tea_table', frames: [table()] },
    { key: 'tea_cushion', frames: [cushion()] },
    ...(['spring', 'summer', 'autumn', 'winter'] as const).map((season) => ({
      key: teaCupKey(season),
      frames: Object.values(TEA_CUP_FRAMES).map((frame) => cup(season, frame)),
    })),
  ];
}
