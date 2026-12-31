// The rooms' three tall cases (32×40 over 2×1): the cottage's books, the studio's tech books and its
// trophies. One walnut case with oak shelves, three shelves high.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import type { Rng } from '@/shared/engine/random';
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
import { dab, INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

/** Where each shelf's things stand (the row above its board), and how much room there is above. */
const SHELVES = [
  { top: 5, foot: 13 },
  { top: 16, foot: 24 },
  { top: 27, foot: 35 },
] as const;
const LEFT = 4;
const RIGHT = 27;

/** The case, empty, then what `fill` puts on each shelf, then its frame round it all. */
function bookcase(
  name: string,
  fill: (c: PixelCanvas, shelf: 0 | 1 | 2, foot: number, rng: Rng) => void,
): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  const rng = rngFor(name);
  fillRect(c, 2, 3, 28, 36, ROOM.walnut.outline);
  SHELVES.forEach(({ top, foot }, i) => {
    fillRect(c, LEFT, top, RIGHT - LEFT + 1, foot - top + 1, INSIDE.case);
    fill(c, i as 0 | 1 | 2, foot, rng);
    board(c, 3, foot + 1, 26, 2, ROOM.oak, rng);
  });
  upright(c, 1, 4, 2, 35, ROOM.oak, rng);
  upright(c, 29, 4, 2, 35, ROOM.oak, rng);
  board(c, 1, 1, 30, 3, ROOM.oak, rng);
  fillRect(c, 3, 4, 26, 1, ROOM.walnut.outline);
  rimAround(c);
  return c;
}

const GILT = hexToRgba('#ecd08a');

/** A row of books from `from` to `to`: each lit on its left, some with a gilt band. */
function books(
  c: PixelCanvas,
  from: number,
  to: number,
  foot: number,
  spines: readonly Rgba[],
  start: number,
  rng: Rng,
): void {
  let x = from;
  for (let n = start; x <= to; n += 3) {
    const width = Math.min(rng.int(2, 3), to - x + 1);
    const height = rng.int(6, 8);
    const top = foot + 1 - height;
    const colour = spines[n % spines.length] ?? GILT;
    fillRect(c, x, top, width, height, colour);
    fillRect(c, x, top, 1, height, lit(colour, 1.22));
    if (width > 1) fillRect(c, x + width - 1, top, 1, height, lit(colour, 0.68));
    if (n % 2 === 0) fillRect(c, x, top + 2, width, 1, GILT);
    x += width;
  }
}

/** Books lying in a pile. */
function pile(c: PixelCanvas, x: number, foot: number, covers: readonly Rgba[]): void {
  covers.forEach((colour, i) => {
    const y = foot - 1 - (covers.length - 1 - i) * 2;
    fillRect(c, x + (i % 2), y, 5, 2, colour);
    fillRect(c, x + (i % 2), y, 5, 1, lit(colour, 1.2));
  });
}

const colours = (...hexes: string[]): Rgba[] => hexes.map((hex) => hexToRgba(hex));
const NOVELS = colours(
  '#a63d40', '#3f6f8f', '#5c8a4a', '#d09a3c', '#7d4f86', '#c96a3c', '#2f5a5c', '#cdb98c',
); // prettier-ignore
const MANUALS = colours(
  '#2f7a7c',
  '#5f7fae',
  '#d8a03c',
  '#3c4a68',
  '#6f8fd8',
  '#d0744a',
  '#4a9a86',
);

/** The cottage's: novels, a trailing plant, a globe and a pile lying down. */
function novels(): PixelCanvas {
  return bookcase('shelf', (c, shelf, foot, rng) => {
    if (shelf === 0) {
      books(c, LEFT, 19, foot, NOVELS, 0, rng);
      vessel(c, 22, foot - 2, 4, 3, ROOM.clay);
      dab(c, [[21, 10], [23, 8], [25, 8], [27, 11], [24, 10], [27, 13]], ROOM.leaf.light); // prettier-ignore
      dab(c, [[22, 9], [24, 9], [26, 10], [27, 12], [21, 11]], ROOM.leaf.base); // prettier-ignore
    } else if (shelf === 1) {
      fillShape(c, (x, y) => insideEllipse(x, y, 7, 20, 2.8, 2.8), ROOM.glaze.base);
      dab(c, [[6, 19], [7, 20], [5, 20], [8, 21]], ROOM.leaf.light); // prettier-ignore
      setPixel(c, 5, 18, ROOM.glaze.light);
      fillRect(c, 6, 23, 2, 1, PALETTE.gold.base);
      fillRect(c, 5, 24, 4, 1, PALETTE.gold.dark);
      books(c, 11, RIGHT, foot, NOVELS, 3, rng);
    } else {
      books(c, LEFT, 20, foot, NOVELS, 6, rng);
      pile(c, 22, foot, NOVELS.slice(0, 3));
    }
  });
}

/** The studio's: manuals, a tablet showing a chart, a little robot and a cactus. */
function techBooks(): PixelCanvas {
  const screen = PALETTE.screen;
  return bookcase('tech', (c, shelf, foot, rng) => {
    if (shelf === 0) {
      books(c, LEFT, 20, foot, MANUALS, 1, rng);
      vessel(c, 23, foot - 2, 4, 3, ROOM.clay);
      fillRect(c, 24, foot - 7, 2, 5, ROOM.leaf.base);
      dab(c, [[23, foot - 5], [26, foot - 6], [24, foot - 7]], ROOM.leaf.light); // prettier-ignore
    } else if (shelf === 1) {
      books(c, LEFT, 16, foot, MANUALS, 2, rng);
      fillRect(c, 19, foot - 7, 8, 8, screen.body);
      fillRect(c, 20, foot - 6, 6, 6, screen.base);
      [2, 3, 1, 4, 5].forEach((height, i) => {
        fillRect(c, 20 + i, foot - height, 1, height, i % 2 ? screen.glow : PALETTE.gold.light);
      });
    } else {
      // A tin robot beside its books.
      stamp(
        c,
        LEFT + 1,
        foot - 7,
        ['..r..', 'lllld', 'lslsd', 'lllld', '.ddd.', 'llrld', 'lllld', 'd...d'],
        { r: hexToRgba('#d8564a'), l: ROOM.iron.highlight, d: ROOM.iron.light, s: screen.glow },
      );
      books(c, 12, RIGHT, foot, MANUALS, 4, rng);
    }
  });
}

/** A gold cup, its foot at (x, bottom): a bowl with two handles, bright down its left side. */
function cup(c: PixelCanvas, x: number, bottom: number, big: boolean): void {
  const g = PALETTE.gold;
  const colour = { h: g.highlight, l: g.light, b: g.base, d: g.dark, k: ROOM.walnut.light };
  if (big) {
    stamp(c, x - 4, bottom - 7, ['dhlbbbbdd', 'd.hlbbb.d', '.dhlbbbd.', '..hlbbd..', '...lb....', '...lb....', '..lbbd...', '.kkkkkk..'], colour); // prettier-ignore
  } else {
    stamp(c, x - 3, bottom - 5, ['dhlbbdd', 'dhlbb.d', '.hlbbd.', '...b...', '..lbd..', '..kkk..'], colour); // prettier-ignore
  }
}

/** The studio's trophies: cups, a medal on its ribbon and a plaque with a star. */
function trophies(): PixelCanvas {
  const g = PALETTE.gold;
  return bookcase('trophies', (c, shelf, foot) => {
    // A soft light at the back of each shelf, so the gold stands out.
    fillRect(c, LEFT, foot - 7, RIGHT - LEFT + 1, 7, hexToRgba('#40241a'));
    if (shelf === 0) {
      cup(c, 10, foot, true);
      cup(c, 21, foot, false);
    } else if (shelf === 1) {
      fillRect(c, 7, foot - 8, 2, 4, hexToRgba('#c84a44'));
      fillRect(c, 11, foot - 8, 2, 4, hexToRgba('#5a82c8'));
      dab(c, [[9, foot - 5], [10, foot - 5]], hexToRgba('#c84a44')); // prettier-ignore
      fillShape(c, (x, y) => insideEllipse(x, y, 10, foot - 2, 3, 3), g.base);
      dab(c, [[8, foot - 3], [9, foot - 4], [9, foot - 3]], g.highlight); // prettier-ignore
      dab(c, [[10, foot - 1], [11, foot - 2]], g.dark); // prettier-ignore
      cup(c, 21, foot, true);
    } else {
      fillRect(c, 6, foot - 8, 11, 9, ROOM.oak.base);
      fillRect(c, 6, foot - 8, 11, 1, ROOM.oak.highlight);
      fillRect(c, 6, foot, 11, 1, ROOM.oak.dark);
      stamp(c, 8, foot - 7, ['...l...', '..lll..', 'hlllllb', '.hlllb.', '.lllbb.', '.l...b.'], {
        h: g.highlight,
        l: g.light,
        b: g.base,
      });
      cup(c, 23, foot, false);
    }
  });
}

export function paintBookcaseSprites(): SpriteSource[] {
  return [
    { key: 'bookshelf', frames: [novels()] },
    { key: 'tech_shelf', frames: [techBooks()] },
    { key: 'trophy_shelf', frames: [trophies()] },
  ];
}
