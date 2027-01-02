// Inside the post office: the wall of pigeonholes, the sorting table, the parcels on their shelf and the
// counter with its bell and scales. (The corner where you can write a letter is in paintPostCorner.ts.)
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
import { INSIDE, lit, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, iron, linen } = ROOM;
const BRASS = PALETTE.gold;
/** The post's own colours, as on Pip's cap and bag. */
export const POST = {
  navyDark: hexToRgba('#22305a'),
  navy: hexToRgba('#33477c'),
  navyLight: hexToRgba('#4e66a4'),
  orange: hexToRgba('#ec7426'),
  orangeLight: hexToRgba('#f8a050'),
  wax: hexToRgba('#c84444'),
} as const;
const CARD = {
  outline: hexToRgba('#7a4e28'),
  dark: hexToRgba('#b88448'),
  base: hexToRgba('#d8a868'),
  light: hexToRgba('#ecc890'),
} as const;
const ENVELOPES: readonly Rgba[] = [
  linen.highlight,
  hexToRgba('#f6dca8'),
  hexToRgba('#c6dcf0'),
  hexToRgba('#f4c4c0'),
];

/** Letters on their way to a pigeonhole, in Pip's hands. */
export const PIP_LETTERS_KEY = 'pip_letters';

type Tie = 'red' | 'blue' | 'twine';
const TIES: Readonly<Record<Tie, Rgba>> = {
  red: hexToRgba('#e05a52'),
  blue: POST.navyLight,
  twine: hexToRgba('#f4e4bc'),
};

/** A brown paper parcel tied with string, standing on `foot`; a label on the bigger ones. */
export function parcel(
  c: PixelCanvas,
  x: number,
  foot: number,
  width: number,
  height: number,
  tie: Tie = 'twine',
): void {
  const y = foot - height;
  fillRect(c, x, y, width, height, CARD.base);
  fillRect(c, x, y, width, 2, CARD.light);
  fillRect(c, x, y + 2, 1, height - 2, CARD.light);
  fillRect(c, x + width - 1, y + 2, 1, height - 2, CARD.dark);
  fillRect(c, x, foot - 1, width, 1, CARD.dark);
  const string = TIES[tie];
  const across = y + Math.max(3, Math.floor(height * 0.55));
  fillRect(c, x, across, width, 1, string);
  const middle = x + Math.floor(width / 2);
  fillRect(c, middle, y, 1, height, string);
  setPixel(c, middle - 1, y, lit(string, 1.2));
  setPixel(c, middle + 1, y, lit(string, 0.8));
  if (width > 10 && height > 8) {
    fillRect(c, x + 2, foot - 4, 4, 2, linen.highlight);
    setPixel(c, x + width - 3, y + 3, POST.orange);
  }
}

const HOLES = { columns: 7, rows: 4, width: 8, height: 8 } as const;

/** 64×44 over 4×1: a little box for everybody on the island, letters leaning in most of them. */
function pigeonholes(): PixelCanvas {
  const c = createPixelCanvas(64, 44);
  const rng = rngFor('pigeonholes');
  fillRect(c, 1, 2, 62, 41, INSIDE.case);
  for (const x of [1, 60]) upright(c, x, 2, 3, 41, oak, rng);
  for (let row = 0; row < HOLES.rows; row++) {
    for (let column = 0; column < HOLES.columns; column++) {
      const x = 4 + column * HOLES.width;
      const y = 6 + row * HOLES.height;
      // What has come for them: a few letters leaning, a small parcel, or nothing today.
      const has = rng.next();
      if (has < 0.13) parcel(c, x + 1, y + 7, 6, 4, 'red');
      else if (has < 0.78) {
        for (let i = 0; i < rng.int(1, 3); i++) {
          const paper = ENVELOPES[rng.int(0, ENVELOPES.length - 1)] ?? linen.light;
          const top = rng.int(2, 3);
          fillRect(c, x + 1 + i * 2, y + top, 2, 7 - top, paper);
          fillRect(c, x + 2 + i * 2, y + top + 1, 1, 6 - top, lit(paper, 0.82));
        }
      }
      fillRect(c, x + 7, y, 1, HOLES.height, oak.base);
      fillRect(c, x - 1, y, 1, HOLES.height, oak.light);
    }
    board(c, 3, 4 + (row + 1) * HOLES.height + 1, 58, 2, oak, rng);
    // A brass number under each box.
    for (let column = 0; column < HOLES.columns; column++) {
      setPixel(c, 7 + column * HOLES.width, 6 + (row + 1) * HOLES.height - 1, BRASS.highlight);
    }
  }
  fillRect(c, 1, 39, 62, 4, oak.dark);
  fillRect(c, 1, 39, 62, 1, oak.light);
  board(c, 1, 1, 62, 4, oak, rng);
  // The post horn, in brass over the middle.
  fillRect(c, 24, 1, 16, 4, POST.navy);
  fillRect(c, 24, 1, 16, 1, POST.navyLight);
  // prettier-ignore
  stamp(c, 27, 1, ['.bb....b', 'b..bbbbb', '.bb....b'], { b: BRASS.light });
  rimAround(c);
  return c;
}

/** 48×24 over 3×1: letters in rows, one opened sack's worth, a lamp-black stamp and its pad. */
function sortingTable(): PixelCanvas {
  const c = createPixelCanvas(48, 24);
  const rng = rngFor('sorting table');
  for (const x of [3, 42]) upright(c, x, 13, 3, 10, oak, rng);
  fillRect(c, 5, 13, 38, 5, oak.dark);
  for (const x of [8, 26]) {
    fillRect(c, x, 14, 14, 3, oak.base);
    setPixel(c, x + 7, 15, BRASS.light);
  }
  board(c, 1, 2, 46, 4, oak, rng);
  board(c, 1, 5, 46, 4, oak, rng);
  board(c, 1, 8, 46, 3, oak, rng);
  fillRect(c, 1, 11, 46, 2, oak.dark);
  // Three rows of post, every letter a little askew, and the pile called "Hmm".
  for (let i = 0; i < 3; i++) {
    for (let n = 0; n < 4; n++) {
      const paper = ENVELOPES[(i + n) % ENVELOPES.length] ?? linen.light;
      const x = 4 + i * 9 + (n % 2);
      const y = 8 - n * 2;
      fillRect(c, x, y, 7, 2, paper);
      fillRect(c, x, y + 1, 7, 1, lit(paper, 0.84));
      if (n === 3) setPixel(c, x + 5, y, POST.wax);
    }
  }
  fillRect(c, 32, 6, 7, 4, linen.light);
  fillRect(c, 32, 9, 7, 1, linen.dark);
  fillRect(c, 33, 5, 6, 1, linen.base);
  // The stamp on its pad.
  fillRect(c, 41, 8, 5, 2, POST.navyDark);
  fillRect(c, 42, 7, 3, 1, iron.light);
  fillRect(c, 43, 4, 1, 3, walnut.light);
  setPixel(c, 43, 3, walnut.highlight);
  rimAround(c);
  return c;
}

/** 48×44 over 3×1: parcels of every size on three shelves. */
function parcelShelf(): PixelCanvas {
  const c = createPixelCanvas(48, 44);
  const rng = rngFor('parcel shelf');
  fillRect(c, 1, 2, 46, 41, INSIDE.case);
  for (const x of [1, 44]) upright(c, x, 2, 3, 41, walnut, rng);
  // Upper shelf: small ones, a hat box, a rolled map. Lower: the heavy ones.
  parcel(c, 5, 15, 9, 7, 'red');
  parcel(c, 7, 8, 6, 3, 'blue');
  // prettier-ignore
  stamp(c, 17, 5, ['.nnnnnnnn.', 'nhhhhhhhhn', 'pppppppppp', 'pwppwppwpd', 'pppppppppd', 'pwppwppwpd', 'pppppppppd', 'pppppppppd', 'pppppppppd', '.dddddddd.'], {
    n: POST.navy, h: POST.navyLight, p: hexToRgba('#e8a8a0'), w: linen.highlight, d: hexToRgba('#c07c78'),
  });
  parcel(c, 30, 15, 13, 6);
  for (const [x, top] of [
    [32, 4],
    [37, 5],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, top, 3, 5, linen.light);
    fillRect(c, x + 2, top, 1, 5, linen.dark);
    fillRect(c, x, top + 2, 3, 1, POST.wax);
  }
  parcel(c, 5, 28, 15, 9, 'blue');
  parcel(c, 22, 28, 8, 6, 'red');
  parcel(c, 32, 28, 11, 10);
  parcel(c, 5, 41, 11, 10, 'red');
  parcel(c, 18, 41, 17, 9);
  parcel(c, 20, 32, 9, 4, 'blue');
  parcel(c, 36, 41, 8, 7, 'blue');
  for (const y of [15, 28]) {
    board(c, 4, y, 40, 2, walnut, rng);
    fillRect(c, 4, y + 2, 40, 1, lit(INSIDE.case, 0.6));
  }
  board(c, 1, 41, 46, 2, walnut, rng);
  board(c, 1, 1, 46, 3, walnut, rng);
  fillRect(c, 2, 1, 44, 1, walnut.highlight);
  rimAround(c);
  return c;
}

/** 64×30 over 4×1: navy panels with an envelope on each, a brass bell, the scales and a rack of stamps. */
function counter(): PixelCanvas {
  const c = createPixelCanvas(64, 30);
  const rng = rngFor('post counter');
  fillRect(c, 2, 14, 60, 15, walnut.base);
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 14;
    fillRect(c, x, 16, 12, 10, POST.navyDark);
    fillRect(c, x + 1, 17, 10, 8, POST.navy);
    fillRect(c, x + 1, 17, 10, 1, POST.navyLight);
    // prettier-ignore
    stamp(c, x + 2, 19, ['bbbbbbbb', 'b.b..b.b', 'b..bb..b', 'bbbbbbbb'], { b: BRASS.light });
  }
  for (const x of [2, 60]) upright(c, x, 14, 2, 15, walnut, rng);
  fillRect(c, 2, 27, 60, 2, walnut.dark);
  board(c, 1, 7, 62, 3, oak, rng);
  board(c, 1, 9, 62, 3, oak, rng);
  fillRect(c, 1, 7, 62, 1, oak.highlight);
  fillRect(c, 1, 12, 62, 1, oak.dark);
  fillRect(c, 1, 13, 62, 1, walnut.outline);
  // prettier-ignore
  stamp(c, 5, 4, ['...k...', '..hbb..', '.hbbbd.', '.hbbbd.', 'kkkkkkk'], {
    h: BRASS.highlight, b: BRASS.base, d: BRASS.dark, k: BRASS.outline,
  });
  // The scales: a letter on one pan, a weight on the other.
  // prettier-ignore
  stamp(c, 42, 0, [
    '.......b.......',
    '.bbbbbbhbbbbbb.',
    '.k.....b.....k.',
    'k.k....b....k.k',
    'wwww...b...iik.',
    'ddddd..b..ddddd',
    '.ddd...b...ddd.',
    '......bbb......',
    '.....bbbbb.....',
  ], { b: BRASS.base, h: BRASS.highlight, k: BRASS.dark, d: BRASS.light, w: linen.highlight, i: iron.base });
  // A sheet of stamps, and the pen on its string.
  fillRect(c, 20, 7, 12, 3, linen.light);
  for (let i = 0; i < 4; i++) {
    setPixel(c, 21 + i * 3, 8, [POST.orange, POST.navyLight, POST.wax, ROOM.leaf.base][i] ?? POST.wax); // prettier-ignore
    setPixel(c, 22 + i * 3, 8, [POST.orangeLight, POST.navy, POST.wax, ROOM.leaf.light][i] ?? POST.wax); // prettier-ignore
  }
  rimAround(c);
  return c;
}

/** 11×8: a fan of three letters. */
function lettersInHand(): PixelCanvas {
  const c = createPixelCanvas(11, 8);
  // prettier-ignore
  stamp(c, 1, 1, ['bbb...ppp', 'bbwwwwwpp', 'bwkwwwkwp', 'bwwkwkwwp', '.wwwrwww.', '.ddddddd.'], {
    b: hexToRgba('#c6dcf0'), p: hexToRgba('#f4c4c0'), w: linen.highlight, k: linen.dark, d: linen.dark, r: POST.wax,
  });
  rimAround(c);
  return c;
}

export function paintPostRoomSprites(): SpriteSource[] {
  return [
    { key: 'pigeonholes', frames: [pigeonholes()] },
    { key: 'sorting_table', frames: [sortingTable()] },
    { key: 'parcel_shelf', frames: [parcelShelf()] },
    { key: 'post_counter', frames: [counter()] },
    { key: PIP_LETTERS_KEY, frames: [lettersInHand()] },
  ];
}
