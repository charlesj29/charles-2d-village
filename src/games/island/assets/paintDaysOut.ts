// What goes along on a day out: the rug and the easel by the lookout (its picture comes along as you look),
// towels and striped parasols for the beach, and what there is to pick in the woods each season.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { SEASONS, type Season } from '../core/systems/seasons';
import { stamp } from './paint';
import { paintLetters } from './paintLetters';
import { lit, rngFor, ROOM } from './roomTones';
import { board, rimAround, upright } from './timber';

export const DAY_OUT_KEYS = {
  rug: 'outing_rug',
  /** Frames: just begun, half done, finished. */
  easel: 'outing_easel',
  towels: ['outing_towel_coral', 'outing_towel_sky', 'outing_towel_lemon'],
  parasols: ['outing_parasol_coral', 'outing_parasol_sky'],
  crook: 'outing_crook',
  basket: 'outing_basket',
  pail: 'outing_pail',
  brush: 'outing_brush',
} as const;
export const patchKey = (season: Season): string => `outing_patch_${season}`;

const c = hexToRgba;
const CREAM = c('#fff6e2');

// ---- The rug: two tiles square, woven in stripes, with a flask and some fruit at the top. ----
const RUG = { width: 32, height: 29 } as const;
const STRIPES: readonly Rgba[] = [
  c('#3f8f92'),
  c('#3f8f92'),
  c('#67b3ac'),
  CREAM,
  c('#e9a25c'),
  CREAM,
  c('#67b3ac'),
];
// prettier-ignore
const FLASK = ['.ss.', 'ssss', 'rRRr', 'rtRr', 'rtRr', 'rtRr', 'rRRr'];
// prettier-ignore
const FRUIT = ['...g....', '.aag.pp.', 'aAaappPp', 'wwwwwwww', '.WWWWWW.'];
const SNACK: Readonly<Record<string, Rgba>> = {
  s: c('#d9dce6'),
  r: c('#b0443e'),
  R: c('#d65f50'),
  t: c('#f59a80'),
  g: c('#4f8f45'),
  a: c('#e0523f'),
  A: c('#ff8f70'),
  p: c('#e8b84a'),
  P: c('#ffdd80'),
  w: c('#fff6e2'),
  W: c('#cbb894'),
};

function rug(): PixelCanvas {
  const canvas = createPixelCanvas(RUG.width, RUG.height);
  const last = RUG.width - 1;
  for (let y = 1; y < RUG.height - 1; y++) {
    const stripe = STRIPES[Math.floor((y - 1) / 2) % STRIPES.length] ?? CREAM;
    for (let x = 2; x < last - 1; x++) {
      const weave = (x + y) % 2 === 0 ? 0.96 : 1;
      setPixel(canvas, x, y, lit(stripe, weave));
    }
    // A fringe at either end.
    if (y % 2 === 1) {
      for (const x of [0, 1, last - 1, last]) setPixel(canvas, x, y, c('#f2e2bd'));
    }
  }
  fillRect(canvas, 2, 0, RUG.width - 4, 1, c('#2e6d72'));
  fillRect(canvas, 2, RUG.height - 1, RUG.width - 4, 1, c('#2e6d72'));
  const snack = createPixelCanvas(20, 10);
  stamp(snack, 1, 1, FLASK, SNACK);
  stamp(snack, 9, 3, FRUIT, SNACK);
  rimAround(snack);
  copy(snack, canvas, 7, 2);
  return canvas;
}

/** Paints one canvas onto another (clear pixels leave what is there). */
function copy(from: PixelCanvas, to: PixelCanvas, left: number, top: number): void {
  for (let y = 0; y < from.height; y++) {
    for (let x = 0; x < from.width; x++) {
      const at = (y * from.width + x) * 4;
      if ((from.data[at + 3] ?? 0) === 0) continue;
      setPixel(to, left + x, top + y, [
        from.data[at] ?? 0,
        from.data[at + 1] ?? 0,
        from.data[at + 2] ?? 0,
        255,
      ]);
    }
  }
}

// ---- The easel: three legs and a picture of the sea. ----
const EASEL = { width: 20, height: 31 } as const;
const PICTURE = { x: 3, y: 5, width: 14, height: 11 } as const;
const PAPER = { base: c('#fdf8ec'), shade: c('#e4dac4'), line: c('#a9b6c4') } as const;
const SKY = [c('#8fd0ee'), c('#a8dcf0'), c('#c6e8ee'), c('#f5e6c0')] as const;
const SEA = [c('#3f8fc0'), c('#4fa5cc'), c('#2f76ac')] as const;
/** The horizon, from the top of the picture. */
const HORIZON = 5;

function easel(stage: 0 | 1 | 2): PixelCanvas {
  const canvas = createPixelCanvas(EASEL.width, EASEL.height);
  const { oak } = ROOM;
  const rng = rngFor('easel');
  // The back leg, then the two in front, splayed.
  upright(canvas, 9, 3, 2, 24, oak, rng);
  for (let y = 2; y < EASEL.height - 1; y++) {
    const out = Math.round((y - 2) * 0.24);
    fillRect(canvas, 8 - out, y, 2, 1, y % 7 === 3 ? oak.dark : oak.light);
    fillRect(canvas, 10 + out, y, 2, 1, y % 7 === 5 ? oak.dark : oak.base);
  }
  // The ledge the picture stands on.
  board(canvas, 2, PICTURE.y + PICTURE.height, 16, 2, oak, rng);
  const { x: left, y: top, width, height } = PICTURE;
  fillRect(canvas, left, top, width, height, PAPER.base);
  fillRect(canvas, left + width - 1, top, 1, height, PAPER.shade);
  const inside = (x: number, y: number, colour: Rgba): void =>
    setPixel(canvas, left + 1 + x, top + 1 + y, colour);
  const [wide, tall] = [width - 2, height - 2];
  if (stage === 0) {
    for (let x = 1; x < wide - 1; x++) inside(x, HORIZON, PAPER.line);
  } else {
    for (let y = HORIZON; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        const wave = (x * 2 + y * 3) % 7;
        inside(x, y, wave === 0 ? c('#bfe6ee') : (SEA[(y - HORIZON) % SEA.length] ?? SEA[0]));
      }
    }
    for (let y = 0; y < HORIZON; y++) {
      // (Half done: the sky only so far across.)
      const across = stage === 2 ? wide : Math.round(wide * 0.55) - y;
      for (let x = 0; x < across; x++) inside(x, y, SKY[y] ?? SKY[3]);
    }
  }
  if (stage === 2) {
    for (const [x, y] of [
      [2, 1],
      [3, 1],
      [4, 1],
      [3, 0],
    ] as const) {
      inside(x, y, c('#ffffff'));
    }
    inside(9, 2, c('#ffd36a'));
    inside(10, 2, c('#ffd36a'));
    // A little boat.
    inside(7, 4, c('#ffffff'));
    inside(7, 5, c('#b0443e'));
    inside(8, 5, c('#b0443e'));
  }
  rimAround(canvas);
  return canvas;
}

// ---- The beach. ----
const TOWEL = { width: 15, height: 31 } as const;
const TOWELS = {
  outing_towel_coral: [c('#ef7f68'), c('#ffb39a')],
  outing_towel_sky: [c('#4f9fd0'), c('#9fd2ec')],
  outing_towel_lemon: [c('#f2b843'), c('#ffe08c')],
} as const;

function towel([deep, pale]: readonly [Rgba, Rgba]): PixelCanvas {
  const canvas = createPixelCanvas(TOWEL.width, TOWEL.height);
  const last = TOWEL.height - 1;
  for (let y = 1; y < last; y++) {
    // Broad stripes at the ends, thin ones between.
    const band = Math.min(y, last - y);
    const stripe = band < 4 ? deep : band < 6 ? CREAM : Math.floor(y / 2) % 4 === 0 ? pale : CREAM;
    for (let x = 1; x < TOWEL.width - 1; x++) {
      setPixel(canvas, x, y, lit(stripe, (x + y * 2) % 5 === 0 ? 0.95 : 1));
    }
    setPixel(canvas, 0, y, lit(stripe, 0.86));
    setPixel(canvas, TOWEL.width - 1, y, lit(stripe, 0.78));
  }
  for (let x = 1; x < TOWEL.width - 1; x += 2) {
    setPixel(canvas, x, 0, CREAM);
    setPixel(canvas, x, last, lit(CREAM, 0.84));
  }
  return canvas;
}

const PARASOL = { width: 36, height: 44 } as const;
const PARASOLS = {
  outing_parasol_coral: [c('#ee6f5c'), c('#fff3dd')],
  outing_parasol_sky: [c('#3f9bc4'), c('#fff3dd')],
} as const;
const CANOPY = { middle: 17.5, top: 3, height: 15, half: 16.5, ribs: 7 } as const;

/** Seen from a little above: a dome in wedges that narrow to its tip, scalloped along the hem. */
function parasol([deep, pale]: readonly [Rgba, Rgba]): PixelCanvas {
  const canvas = createPixelCanvas(PARASOL.width, PARASOL.height);
  const { oak } = ROOM;
  fillRect(canvas, 17, CANOPY.top + CANOPY.height - 2, 1, PARASOL.height - 20, oak.light);
  fillRect(canvas, 18, CANOPY.top + CANOPY.height - 2, 1, PARASOL.height - 20, oak.dark);
  for (let row = 0; row < CANOPY.height + 2; row++) {
    const down = Math.min(1, row / (CANOPY.height - 1));
    const half = CANOPY.half * Math.sqrt(1 - (1 - down) ** 2);
    for (let x = 0; x < PARASOL.width; x++) {
      const across = (x - CANOPY.middle) / Math.max(1, half);
      if (Math.abs(across) > 1) continue;
      // Where on the round of it (the wedges look narrower towards the sides).
      const round = Math.asin(across) / Math.PI + 0.5;
      const wedge = round * CANOPY.ribs;
      if (row >= CANOPY.height) {
        // The hem hangs in scallops.
        const hang = Math.sin((wedge % 1) * Math.PI);
        if (hang < (row - CANOPY.height + 1) * 0.42) continue;
      }
      const colour = Math.floor(wedge) % 2 === 0 ? deep : pale;
      const light = 1.06 - Math.max(0, across) * 0.2 - down * 0.1;
      const hem = row >= CANOPY.height - 1 ? 0.88 : 1;
      setPixel(canvas, x, CANOPY.top + row, lit(colour, light * hem));
    }
  }
  fillRect(canvas, 17, 1, 2, 2, oak.highlight);
  rimAround(canvas);
  return canvas;
}

// ---- To pick in the woods: small clumps, rooted at the foot of their tile. ----
// prettier-ignore
const PATCHES: Readonly<Record<Season, readonly string[]>> = {
  spring: [
    '....w.......w...',
    '...wWw.h...wWw..',
    '....w..hl...w...',
    '.h..d.hlb.h.d.h.',
    '.lh.dhlbb.lhdhl.',
    '..lhdlbb.hlbdlb.',
    'h.blhlb.hlbblb.h',
    'lhbblbbhlbbbbbhl',
    '.lbbbbblbbbbbbl.',
    '..dbbdbbbdbbdd..',
  ],
  summer: [
    '.....hl..hl.....',
    '..hl.lbhlbb.hl..',
    '.hlbbbqblbbhlbb.',
    'hlbqbbBbbqbbbqbl',
    'lbbBhlbbbBhlbBbb',
    'bqbblbbqbblbbbqb',
    'bBbbbqbBbbbqbbBd',
    '.bdbbBbbdbbBbbd.',
    '..ddbbddbbddbd..',
  ],
  autumn: [
    '.....eee........',
    '...eeEEeo.......',
    '..eEEeeeoo......',
    '..oeeeeoo..eee..',
    '...ossso..eEEeo.',
    '.ee.ss...oeeeeo.',
    'eEeo.ss...osso..',
    'oeoo.ss....ss...',
    '.ss..ssn...ssn..',
    '.ssn.nnn...nn...',
  ],
  winter: [
    '................',
    '.....jJ.........',
    '....jJkj...JJ...',
    '...jkJjkj.jkJj..',
    '..jJjkJjk.kJkjJ.',
    '..kjJkjJk.jkJjk.',
    '...kjkjk.v.kjk..',
    '.v..vvv.vVv.vv..',
    'vVvvVVvvVVVvVVvv',
  ],
};
const GROWING: Readonly<Record<string, Rgba>> = {
  h: c('#a9dc70'),
  l: c('#74bb50'),
  b: c('#47903f'),
  d: c('#2d6a38'),
  w: c('#ffffff'),
  W: c('#ffe58a'),
  q: c('#8f9df0'), // blueberries: the bloom on them
  B: c('#4450a8'),
  e: c('#c98643'), // mushrooms
  E: c('#eebb78'),
  o: c('#8a5530'),
  s: c('#fbeed4'),
  n: c('#5f7a3a'),
  j: c('#8a5a38'), // cones
  J: c('#c08c58'),
  k: c('#5a3724'),
  v: c('#d3e2f2'), // snow
  V: c('#ffffff'),
};

const patch = (season: Season): PixelCanvas => {
  const rows = PATCHES[season];
  const canvas = createPixelCanvas(18, rows.length + 2);
  stamp(canvas, 1, 1, rows, GROWING);
  rimAround(canvas);
  return canvas;
};

// ---- In their hands. ----
const HELD: Readonly<Record<string, Rgba>> = {
  o: c('#4a2e1c'),
  h: c('#b07a44'),
  H: c('#d8a566'),
  s: c('#d8a452'),
  d: c('#a4722e'),
  g: c('#6fae4c'),
  r: c('#e8604c'),
  p: c('#8f7fe0'),
  b: c('#4f9fd0'),
  B: c('#9fd2ec'),
  w: c('#fff6e2'),
  y: c('#ffd45c'),
  m: c('#aab0bc'),
};
// prettier-ignore
const CROOK = ['.ooo..', 'oHhho.', 'ohooho', '.o..ho', '...oho', '...oho', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '..oho.', '...o..'];
// prettier-ignore
const BASKET = ['..hHHh..', '.h....h.', 'ogrgpgro', 'osdsdsdo', 'odsdsdso', '.osdsdo.', '..oooo..'];
// prettier-ignore
const PAIL = ['.mmmm.', 'm....m', 'obwybo', 'oBbbbo', 'oBbbbo', '.obbo.', '..oo..'];
// prettier-ignore
const BRUSH = ['.....rr', '....rro', '...mo..', '..ho...', '.ho....', 'ho.....'];

const held = (rows: readonly string[]): PixelCanvas =>
  paintLetters(rows, rows[0]?.length ?? 0, (letter) => HELD[letter] ?? null);

export function paintDayOutSprites(): SpriteSource[] {
  return [
    { key: DAY_OUT_KEYS.rug, frames: [rug()] },
    { key: DAY_OUT_KEYS.easel, frames: [easel(0), easel(1), easel(2)] },
    ...DAY_OUT_KEYS.towels.map((key) => ({ key, frames: [towel(TOWELS[key])] })),
    ...DAY_OUT_KEYS.parasols.map((key) => ({ key, frames: [parasol(PARASOLS[key])] })),
    ...SEASONS.map((season) => ({ key: patchKey(season), frames: [patch(season)] })),
    { key: DAY_OUT_KEYS.crook, frames: [held(CROOK)] },
    { key: DAY_OUT_KEYS.basket, frames: [held(BASKET)] },
    { key: DAY_OUT_KEYS.pail, frames: [held(PAIL)] },
    { key: DAY_OUT_KEYS.brush, frames: [held(BRUSH)] },
  ];
}
