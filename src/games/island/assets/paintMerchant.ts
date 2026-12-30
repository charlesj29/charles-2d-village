// The travelling merchant's things: the tall pack they carry up from the boat (a wooden frame of
// little drawers with a bedroll on top, one sprite per view, like the umbrellas), and the stall it
// turns into on the plaza: trestles and boxes, the boards, the cloth, the striped awning, and
// then the goods, which are different every season.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import type { MerchantSeason } from '../core/systems/merchant';
import { stamp } from './paint';

export type PackView = 'front' | 'back' | 'side';
export const packKey = (view: PackView): string => `merchant_pack_${view}`;
/** The stall going up (or coming down), stage by stage; then full of a season's goods. */
export const MERCHANT_SETUP_KEY = 'merchant_setup';
export const merchantWaresKey = (season: MerchantSeason): string => `merchant_wares_${season}`;
/** Boxes and trestles; the boards; the cloth; the awning. */
export const MERCHANT_SETUP_FRAMES = 4;
/** The stage it is at, this far up (0..1); then come the goods. */
export const merchantStage = (setUp: number): number =>
  Math.min(MERCHANT_SETUP_FRAMES - 1, Math.floor(setUp * MERCHANT_SETUP_FRAMES));
/** From this far up the awning is on it; before, it is only this high (px, its boxes and all). */
export const MERCHANT_AWNING_FROM = (MERCHANT_SETUP_FRAMES - 1) / MERCHANT_SETUP_FRAMES;
export const MERCHANT_TABLE_PX = 26;
/** Its feet are this far above the bottom of its tiles (px). */
export const MERCHANT_FOOT_UP_PX = 4;

const COLOURS = {
  o: '#3a2416', // outline
  h: '#8a5a34', // wood
  H: '#b98350', // wood, lit
  d: '#6b4226', // wood, shaded
  t: '#4aa89c', // teal cloth, lit
  T: '#2f7c78', // ...shaded
  y: '#f0c04c', // brass and gold
  Y: '#b98a2c', // ...shaded
  w: '#fff2d8', // cream
  W: '#d8c4a0', // ...shaded
  v: '#a4589a', // plum stripes, lit
  V: '#74386e', // ...shaded
  r: '#d2543c', // red
  R: '#98342a', // ...shaded
  g: '#7ab648', // leaves
  G: '#4c8232', // ...shaded
  p: '#f49cb4', // pink
  P: '#d0668c', // ...shaded
  b: '#6cb4e4', // blue
  B: '#3c7cb8', // ...shaded
  a: '#f09a3c', // orange
  A: '#c4661e', // ...shaded
  c: '#c8743a', // terracotta and copper
  C: '#8e4a26', // ...shaded
} as const;
const PALETTE = Object.fromEntries(
  Object.entries(COLOURS).map(([letter, hex]) => [letter, hexToRgba(hex)]),
);

// prettier-ignore
const PACK = [
  '..oooooooooooooo..',
  '.ottwwttwwttwwtto.',
  'otttwwttwwttwwttto',
  'oTTTWWTTWWTTWWTTTo',
  '.oooooooooooooooo.',
  '..ohHHHHHHHHHHho..',
  '..ohooooooooooho..',
  '..ohoHHHooHHHoho..',
  '..ohohyhoohyhoho..',
  '..ohohhhoohhhoho..',
  '..ohooooooooooho..',
  '..ohoHHHooHHHoho..',
  '..ohohyhoohyhoho..',
  '..ohohhhoohhhoho..',
  '..ohooooooooooho..',
  '..ohorrrrrrrroho..',
  '..ohoRrRrRrRroho..',
  '..ohooooooooooho..',
  '..ohhhhhhhhhhhho..',
  '..oooooooooooooo..',
];
/** Facing right: the frame's posts against their back. */
// prettier-ignore
const PACK_SIDE = [
  '..ooooo...',
  '.ottttto..',
  'ottwwwtto.',
  'otwoowtto.',
  'oTTwwTTTo.',
  '.oTTTTToo.',
  '..ooooohho',
  '.oHHHHohho',
  '.ohyhhohho',
  '.oooooohho',
  '.oHHHHohho',
  '.ohyhhohho',
  '.oooooohho',
  '.oHHHHohho',
  '.ohyhhohho',
  '.oooooohho',
  '.orrrrohho',
  '.oRRRRohho',
  '.ohhhhhhho',
  '.ooooooooo',
];

/** The stall's sprite: its two tiles, and a little over at each side for the awning. */
const STALL = { width: 40, height: 55 } as const;
/** The boards' top edge, and the poles' feet. */
const TABLE_TOP = 39;
const TABLE = { left: 4, right: 35 } as const;

/** A small thing on the stall: its rows, and where its left and its bottom row go. */
interface Item {
  readonly rows: readonly string[];
  readonly x: number;
  readonly bottom: number;
}

const put = (canvas: PixelCanvas, { rows, x, bottom }: Item): void =>
  stamp(canvas, x, bottom - rows.length + 1, rows, PALETTE);

const row = (canvas: PixelCanvas, x: number, y: number, letters: string): void =>
  stamp(canvas, x, y, [letters], PALETTE);

/** A trestle's legs, crossed. */
// prettier-ignore
const TRESTLE = [
  'oh...ho',
  'oho.oho',
  '.ohoho.',
  '..oho..',
  '..oho..',
  '.ohoho.',
  '.ohoho.',
  'oho.oho',
  'oho.oho',
  'oh...ho',
  'oo...oo',
];
// prettier-ignore
const BOX = [
  'ooooooooooo',
  'oHHHHHHHHHo',
  'ooooooooooo',
  'ohhhoyohhho',
  'ohhhoooohho',
  'ohhhhhhhhho',
  'odddddddddo',
  'ooooooooooo',
];
// prettier-ignore
const BEDROLL = [
  '.ooooooooo.',
  'ottwwttwwto',
  'oTTWWTTWWTo',
  '.ooooooooo.',
];

function trestles(canvas: PixelCanvas): void {
  put(canvas, { rows: TRESTLE, x: TABLE.left + 2, bottom: STALL.height - 1 });
  put(canvas, { rows: TRESTLE, x: TABLE.right - 8, bottom: STALL.height - 1 });
}

function boards(canvas: PixelCanvas): void {
  const length = TABLE.right - TABLE.left + 1;
  row(canvas, TABLE.left, TABLE_TOP, 'o'.repeat(length));
  row(canvas, TABLE.left, TABLE_TOP + 1, `o${'H'.repeat(length - 2)}o`);
  row(canvas, TABLE.left, TABLE_TOP + 2, `o${'h'.repeat(length - 2)}o`);
  row(canvas, TABLE.left, TABLE_TOP + 3, 'o'.repeat(length));
}

/** Teal, with a gold hem and gold diamonds: down to just above the grass, the feet under it. */
function cloth(canvas: PixelCanvas): void {
  const inside = TABLE.right - TABLE.left - 1;
  const line = (y: number, letterAt: (i: number) => string): void => {
    const letters = Array.from({ length: inside }, (_, i) => letterAt(i)).join('');
    row(canvas, TABLE.left, y, `o${letters}o`);
  };
  const DIAMOND = 6;
  row(canvas, TABLE.left, TABLE_TOP, 'o'.repeat(inside + 2));
  line(TABLE_TOP + 1, () => 't');
  line(TABLE_TOP + 2, () => 't');
  line(TABLE_TOP + 3, () => 'T');
  for (let dy = 0; dy < 5; dy++) {
    const half = 2 - Math.abs(dy - 2);
    line(TABLE_TOP + 4 + dy, (i) => {
      const off = Math.abs((i % DIAMOND) - DIAMOND / 2 + 0.5) - 0.5;
      if (off > half - 0.5) return 't';
      return dy === 2 && off === 0 ? 'w' : 'y';
    });
  }
  line(TABLE_TOP + 9, () => 'T');
  line(TABLE_TOP + 10, () => 'y');
  line(TABLE_TOP + 11, () => 'Y');
  row(canvas, TABLE.left, TABLE_TOP + 12, 'o'.repeat(inside + 2));
  for (const x of [TABLE.left + 2, TABLE.right - 4]) {
    row(canvas, x, TABLE_TOP + 13, 'oho');
    row(canvas, x, TABLE_TOP + 14, 'oho');
    row(canvas, x, TABLE_TOP + 15, 'ooo');
  }
}

const AWNING_ROWS = 11;
/** The poles, and the striped awning over it all, its edge in scallops. */
function awning(canvas: PixelCanvas): void {
  for (const x of [TABLE.left, TABLE.right - 2]) {
    for (let y = AWNING_ROWS; y < TABLE_TOP; y++) row(canvas, x, y, 'oho');
  }
  const STRIPE = 5;
  for (let y = 0; y < AWNING_ROWS; y++) {
    // (Narrower at the back: it slopes down towards you.)
    const inset = Math.max(0, 3 - Math.floor(y / 2));
    const left = 1 + inset;
    const right = STALL.width - 2 - inset;
    for (let x = left; x <= right; x++) {
      const edge = y === 0 || x === left || x === right;
      const band = Math.floor((x - STALL.width / 2 + STRIPE * 10 + STRIPE / 2) / STRIPE);
      const plum = band % 2 === 0;
      const shaded = y >= AWNING_ROWS - 3;
      const letter = plum ? (shaded ? 'V' : 'v') : shaded ? 'W' : 'w';
      row(canvas, x, y, edge ? 'o' : letter);
    }
  }
  // The scallops: a tongue under each stripe.
  for (let x = 1; x <= STALL.width - 2; x++) {
    const along = x - STALL.width / 2 + STRIPE * 10 + STRIPE / 2;
    const band = Math.floor(along / STRIPE);
    const into = Math.floor(along - band * STRIPE);
    const plum = band % 2 === 0;
    const side = into === 0 || into === STRIPE - 1 || x === 1 || x === STALL.width - 2;
    row(canvas, x, AWNING_ROWS, side ? 'o' : plum ? 'V' : 'W');
    if (!side) row(canvas, x, AWNING_ROWS + 1, 'o');
  }
}

/** On the boards (bottom row just over their edge). */
const ON_TABLE = TABLE_TOP;
/** Hanging from the awning, on the side the merchant doesn't stand. */
const HUNG = AWNING_ROWS + 1;

// prettier-ignore
const GOODS: Readonly<Record<MerchantSeason, readonly Item[]>> = {
  // Seedlings in pots, packets of seeds in a tray, a pinwheel, a bird house.
  spring: [
    { x: 6, bottom: ON_TABLE, rows: ['.ooo.', 'opPpo', 'opypo', '.ogo.', 'ooGoo', 'occCo', 'occCo', 'ooooo'] },
    { x: 11, bottom: ON_TABLE, rows: ['.ooo.', 'obBbo', 'obybo', '.ogo.', 'ooGoo', 'occCo', 'occCo', 'ooooo'] },
    { x: 17, bottom: ON_TABLE, rows: ['.oooooooo.', 'orwpwbwyo.', 'orrppbbyyo', 'oHHHHHHHHo', 'ohhhhhhhho', 'oooooooooo'] },
    { x: 28, bottom: ON_TABLE, rows: ['bbor.', '.Boor', 'ooyoo', 'poYA.', '.poaa', '..o..', '..o..', '.oho.', '.ooo.'] },
    { x: 22, bottom: HUNG + 13, rows: ['....o....', '....o....', '...ooo...', '..orrro..', '.orrrrro.', 'oRRRRRRRo', '.owwwwwo.', '.owwowwo.', '.owoooWo.', '.owwowWo.', '.owwhWWo.', '.ooooooo.'] },
  ],
  // Bottles of lemonade, a straw hat, a basket of shells, paper lanterns.
  summer: [
    { x: 7, bottom: ON_TABLE, rows: ['.o.', 'oho', 'owo', 'oyo', 'oyo', 'oYo', 'ooo'] },
    { x: 10, bottom: ON_TABLE, rows: ['.o.', 'oho', 'owo', 'opo', 'opo', 'oPo', 'ooo'] },
    { x: 14, bottom: ON_TABLE, rows: ['...oooo...', '..oyyyyo..', '..orrrro..', 'oyyyyyyyyo', '.oYYYYYYo.', '..oooooo..'] },
    { x: 24, bottom: ON_TABLE, rows: ['.owopowo.', 'opwwpwbpo', 'oHhHhHhHo', 'ohHhHhHho', '.ohHhHho.', '.ooooooo.'] },
    { x: 19, bottom: HUNG + 10, rows: ['...o...', '..ooo..', '.oaaao.', 'oayaaAo', 'oayaaAo', 'oaaaaAo', '.oaAAo.', '..ooo..', '...y...'] },
    { x: 27, bottom: HUNG + 8, rows: ['..o..', '.ooo.', 'obbBo', 'owbBo', 'obbBo', '.ooo.', '..y..'] },
  ],
  // Pumpkins, jars of honey, candles, copper pans.
  autumn: [
    { x: 7, bottom: ON_TABLE, rows: ['....gG...', '..oogoo..', '.oaAaAao.', 'oaaAaAaAo', 'oaaAaAaAo', 'oaAAaAAAo', '.ooooooo.'] },
    { x: 17, bottom: ON_TABLE, rows: ['oooo', 'orRo', 'oyyo', 'oyYo', 'oYYo', 'oooo'] },
    { x: 21, bottom: ON_TABLE, rows: ['oooo', 'orRo', 'oyyo', 'oyYo', 'oYYo', 'oooo'] },
    { x: 26, bottom: ON_TABLE, rows: ['.a..a..', '.y..y..', 'owo.o..', 'owoowo.', 'owoowo.', 'oWooWo.', 'yyyyyyy'] },
    { x: 19, bottom: HUNG + 11, rows: ['...o...', '...o...', '..oho..', '..oho..', '.ooooo.', 'occccco', 'occccCo', 'occcCCo', '.oCCCo.', '..ooo..'] },
    { x: 27, bottom: HUNG + 9, rows: ['..o..', '..o..', '.oho.', '.ooo.', 'occCo', 'occCo', '.oCo.', '..o..'] },
  ],
};

/** The stall as far as it has got: everything up to and including this stage. */
function stallAt(stage: number): PixelCanvas {
  const canvas = createPixelCanvas(STALL.width, STALL.height);
  if (stage < 2) trestles(canvas);
  if (stage >= 1) boards(canvas);
  if (stage >= 2) cloth(canvas);
  if (stage >= 3) awning(canvas);
  if (stage === 0) {
    // The pack, taken to pieces: a drawer box and the bedroll.
    put(canvas, { rows: BOX, x: 15, bottom: STALL.height - 1 });
    put(canvas, { rows: BEDROLL, x: 15, bottom: STALL.height - 1 - BOX.length });
  } else if (stage < 3) {
    put(canvas, { rows: BOX, x: 21, bottom: ON_TABLE });
    if (stage === 1) put(canvas, { rows: BEDROLL, x: 8, bottom: ON_TABLE });
  } else put(canvas, { rows: BOX, x: 21, bottom: ON_TABLE });
  return canvas;
}

function waresOf(season: MerchantSeason): PixelCanvas {
  const canvas = createPixelCanvas(STALL.width, STALL.height);
  cloth(canvas);
  awning(canvas);
  for (const item of GOODS[season]) put(canvas, item);
  return canvas;
}

function paint(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(canvas, 0, 0, rows, PALETTE);
  return canvas;
}

export function paintMerchantSprites(): SpriteSource[] {
  const seasons = Object.keys(GOODS) as MerchantSeason[];
  return [
    { key: packKey('front'), frames: [paint(PACK)] },
    { key: packKey('back'), frames: [paint(PACK)] },
    { key: packKey('side'), frames: [paint(PACK_SIDE)] },
    {
      key: MERCHANT_SETUP_KEY,
      frames: Array.from({ length: MERCHANT_SETUP_FRAMES }, (_, stage) => stallAt(stage)),
    },
    ...seasons.map((season) => ({ key: merchantWaresKey(season), frames: [waresOf(season)] })),
  ];
}
