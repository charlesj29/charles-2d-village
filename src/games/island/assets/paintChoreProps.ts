// Little things villagers hold while they go about their day: a broom (seen
// from the side, sweeping the ground in front, four frames), a water bucket, a fishing rod (seen sideways, from above
// pointing down, or pointing up away from us) with its bobber, and a book.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';

export const CHORE_KEYS = {
  broom: 'chore_broom',
  bucket: 'chore_bucket',
  rodSide: 'chore_rod_side',
  rodDown: 'chore_rod_down',
  rodUp: 'chore_rod_up',
  bobber: 'chore_bobber',
  book: 'chore_book',
  basket: 'chore_basket',
  scoop: 'chore_scoop',
  eggs: 'chore_eggs',
  hay: 'chore_hay',
  stool: 'chore_stool',
  pail: 'chore_pail',
  brush: 'chore_brush',
  letter: 'chore_letter',
  letters: 'chore_letters',
  sandwich: 'chore_sandwich',
  tackle: 'chore_tackle',
  lantern: 'chore_lantern',
  bread: 'chore_bread',
  teaTable: 'chore_tea_table',
  teapot: 'cottage_teapot',
  teacup: 'cottage_teacup',
  lanternGlow: 'glow_lantern',
} as const;
export const BROOM_FRAME_COUNT = 4;
/** The broom sprite (side view, facing right): the hands hold the top-left corner. */
export const BROOM_SPRITE = { width: 16, height: 10 } as const;

const C: Readonly<Record<string, Rgba>> = {
  h: hexToRgba('#7a4a28'), // wood: broom handle, rod
  s: hexToRgba('#e0b85a'), // straw
  d: hexToRgba('#b88a36'), // straw, shaded
  o: hexToRgba('#4a2e1c'), // outline
  m: hexToRgba('#8c8c94'), // metal band
  w: hexToRgba('#5aa2e0'), // water
  l: hexToRgba('#4a5866'), // fishing line: dark, so it shows against the water
  r: hexToRgba('#e04848'), // bobber red
  b: hexToRgba('#fff6e0'), // bobber white, book pages
  c: hexToRgba('#4f7fc0'), // book cover
  u: hexToRgba('#d8c8a0'), // a puff of dust
  e: hexToRgba('#fbf3e2'), // an egg
  g: hexToRgba('#e8c46a'), // grain
  f: hexToRgba('#f0c49a'), // a hand
  t: hexToRgba('#c8924e'), // crust
  a: hexToRgba('#ec7426'), // a seal
  v: hexToRgba('#7cb04a'), // lettuce
  q: hexToRgba('#d8cba8'), // paper, shaded
  n: hexToRgba('#4e8a5a'), // tackle box
  N: hexToRgba('#36664a'),
  k: hexToRgba('#4a4a52'), // lantern frame
  y: hexToRgba('#ffd860'), // lantern light
  W: hexToRgba('#9a6a34'), // wicker, shaded
  L: hexToRgba('#e8b060'), // a loaf
  M: hexToRgba('#c07a34'),
  T: hexToRgba('#f6dca0'),
  E: hexToRgba('#c84a3a'), // tablecloth
  F: hexToRgba('#f0e0c0'),
  Q: hexToRgba('#5aa0e0'), // the teapot's spout
  X: hexToRgba('#c8c8d4'), // china, shaded
  Y: hexToRgba('#ffb030'),
};

function fromRows(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const color = C[letter];
      if (color) setPixel(canvas, x, y, color);
    });
  });
  return canvas;
}

/**
 * One frame of sweeping, seen from the side (facing right): the handle runs
 * from the hands (top left) down to the bristles on the ground, which swing
 * forward and back; at the far end of a stroke a little dust puffs up behind.
 */
function broomFrame(tipX: number, dust: boolean): PixelCanvas {
  const { width, height } = BROOM_SPRITE;
  const canvas = createPixelCanvas(width, height);
  const put = (x: number, y: number, letter: string): void => {
    const color = C[letter];
    if (color && x >= 0 && x < width && y >= 0 && y < height) setPixel(canvas, x, y, color);
  };
  // The handle, from the hands (level with the villager's hand) down to the bristles.
  const steps = 5;
  for (let i = 0; i <= steps; i++) put(Math.round(1 + ((tipX - 1) * i) / steps), i, 'h');
  put(tipX, 6, 'm');
  // Bristles fanning out on the ground.
  for (let x = tipX - 1; x <= tipX + 1; x++) put(x, 7, 's');
  for (let x = tipX - 2; x <= tipX + 2; x++) put(x, 8, x % 2 === 0 ? 's' : 'd');
  for (let x = tipX - 2; x <= tipX + 2; x++) put(x, 9, 'o');
  put(tipX - 2, 7, 'o');
  put(tipX + 2, 7, 'o');
  if (dust) {
    put(tipX - 4, 8, 'u');
    put(tipX - 5, 7, 'u');
    put(tipX - 3, 6, 'u');
  }
  return canvas;
}

/** Where the bristles are in each frame: a stroke forward, then back. */
const BROOM_TIPS = [6, 9, 12, 9] as const;

// prettier-ignore
const BUCKET = ['.oooooo.', 'owwwwwwo', 'ohwwwwho', '.ohhhho.', '.ommmmo.', '.ohhhho.', '..oooo..', '........'];

// Rods start at the hand (one end) and the line hangs from the tip.
// prettier-ignore
const ROD_SIDE = [
  '.............h..', '............h.l.', '..........hh..l.', '........hh....l.', '......hh......l.',
  '....hh........l.', '..hh..........l.', 'oh............l.', '..............l.', '..............l.', '..............l.', '................',
];
// prettier-ignore
const ROD_DOWN = ['oh......', '.h......', '..h.....', '..h.....', '...h....', '...h....', '....h...', '....h...', '.....h..', '.....h..', '......h.', '......l.', '......l.', '......l.', '......l.', '........'];
// prettier-ignore
const ROD_UP = ['......l.', '......l.', '......h.', '......h.', '.....h..', '.....h..', '....h...', '....h...', '...h....', '...h....', '..h.....', '..h.....', '.h......', '.h......', 'oh......', '........'];

// prettier-ignore
const BOBBER = ['.rr.', 'rrrr', 'bbbb', '.bb.'];
// prettier-ignore
/** A wicker laundry basket heaped with folded washing. */
const BASKET = ['..bbccbb..', '.obbccbbo.', 'osdsdsdsdo', 'odsdsdsdso', 'osdsdsdsdo', '.oooooooo.'];
// prettier-ignore
/** A tin scoop of grain, held by its handle (left). */
const SCOOP = ['....gggo', 'hhoggggo', '..ommmmo', '...oooo.'];
// prettier-ignore
/** A small wicker basket with eggs in it. */
const EGGS = ['.eeee.', 'osdsdo', 'odsdso', '.oooo.'];
// prettier-ignore
/** An armful of hay. */
const HAY = ['..s.ss.s..', '.ssdssdss.', 'sdssssdsss', 'ossdssssdo', '.oossssoo.', '...oooo...'];
// prettier-ignore
/** A three-legged milking stool. */
const STOOL = ['oooooooooo', 'ohhhhhhhho', '.oooooooo.', '.oh.oo.ho.', '.oo.oo.oo.'];
// prettier-ignore
/** A tin pail of milk. */
const PAIL = ['.ooooo.', 'obbbbbo', 'ommmmmo', 'ommmmmo', '.ommmo.', '..ooo..'];
// prettier-ignore
/** A grooming brush, held by its long handle (a hand at the left), bristles to the right. */
const BRUSH = ['......ooo..', '......ohsb.', 'ffdddddhsb.', 'ffooooohsb.', '......ohsb.', '......ooo..'];
// prettier-ignore
/** A letter, held out. */
const LETTER = ['oooooo', 'obbbbo', 'obaqbo', 'oooooo'];
// prettier-ignore
/** A bundle of letters, tied. */
const LETTERS = ['ooooooo', 'obbabbo', 'oqqaqqo', 'obbabbo', 'ooooooo'];
// prettier-ignore
/** Half a sandwich. */
const SANDWICH = ['.oooo.', 'obbbto', 'ovvvvo', 'obbbto', '.oooo.'];
// prettier-ignore
/** A small wicker basket of bread, home from the market. */
const BREAD = ['.....oo...', '..oooLoo..', '.oLLTLLMo.', 'ohoooooho.', 'ohWhWhWho.', 'oWhWhWhWo.', '.ooooooo..'];
// prettier-ignore
/** A little table for afternoon tea: a red-checked cloth, a teapot and a cup. */
const TEA_TABLE = [
  '................',
  '......oo........',
  '.....obbo.......',
  '...oobbXboo.....',
  '..oQbbbbXbo.oo..',
  '...obbbXXo.obXo.',
  '....ooooo..oooo.',
  '.oooooooooooooo.',
  'oFEFEFEFEFEFEFEo',
  'oEFEFEFEFEFEFEFo',
  '.oooooooooooooo.',
  '...oh......ho...',
  '...oh......ho...',
  '...oh......ho...',
  '...oo......oo...',
  '................',
];
// prettier-ignore
/** The cottage teapot (white china, a blue band). */
const TEAPOT = ['...oo....', '..obbo...', '.obbbbo..', 'oQbbbbXoo', '.oQQQQXo.', '.obbbXXo.', '..ooooo..'];
// prettier-ignore
/** A cup of tea on its saucer. */
const TEACUP = ['ooooo..', 'oMMMoo.', 'obbbo.o', 'obbboo.', '.ooo...', 'ooooo..'];
// prettier-ignore
/** The angler's tackle box, beside them on the dock. */
const TACKLE = ['...ooo...', '..o...o..', 'ooooooooo', 'onnnnnnno', 'oNNbrNNNo', 'onnnnnnno', 'ooooooooo'];
// prettier-ignore
/** A small oil lantern, lit (the night owl's, on the bench at night). */
const LANTERN = ['...oo...', '..o..o..', '.oooooo.', '.okyYko.', '.oyyyYo.', '.oyyyYo.', '.okyYko.', 'oooooooo'];
/** The lantern's warm light on the ground round it: soft rings, strongest in the middle. */
function lanternGlow(): PixelCanvas {
  const width = 40;
  const height = 24;
  const canvas = createPixelCanvas(width, height);
  const alphas = [30, 56, 84] as const;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x + 0.5 - width / 2) / (width / 2);
      const dy = (y + 0.5 - height / 2) / (height / 2);
      const ring = Math.floor((1 - Math.hypot(dx, dy)) * alphas.length);
      const alpha = alphas[Math.min(ring, alphas.length - 1)];
      if (ring >= 0 && alpha !== undefined) setPixel(canvas, x, y, hexToRgba('#ffc46a', alpha));
    }
  }
  return canvas;
}
// prettier-ignore
const BOOK = ['.bbbb.', 'cbbbbc', 'cbbbbc', 'cccccc'];

export function paintChorePropSprites(): SpriteSource[] {
  return [
    { key: CHORE_KEYS.broom, frames: BROOM_TIPS.map((tip, i) => broomFrame(tip, i === 2)) },
    { key: CHORE_KEYS.bucket, frames: [fromRows(BUCKET)] },
    { key: CHORE_KEYS.rodSide, frames: [fromRows(ROD_SIDE)] },
    { key: CHORE_KEYS.rodDown, frames: [fromRows(ROD_DOWN)] },
    { key: CHORE_KEYS.rodUp, frames: [fromRows(ROD_UP)] },
    { key: CHORE_KEYS.bobber, frames: [fromRows(BOBBER)] },
    { key: CHORE_KEYS.letter, frames: [fromRows(LETTER)] },
    { key: CHORE_KEYS.letters, frames: [fromRows(LETTERS)] },
    { key: CHORE_KEYS.sandwich, frames: [fromRows(SANDWICH)] },
    { key: CHORE_KEYS.teapot, frames: [fromRows(TEAPOT)] },
    { key: CHORE_KEYS.teacup, frames: [fromRows(TEACUP)] },
    { key: CHORE_KEYS.teaTable, frames: [fromRows(TEA_TABLE)] },
    { key: CHORE_KEYS.bread, frames: [fromRows(BREAD)] },
    { key: CHORE_KEYS.tackle, frames: [fromRows(TACKLE)] },
    { key: CHORE_KEYS.lantern, frames: [fromRows(LANTERN)] },
    { key: CHORE_KEYS.lanternGlow, frames: [lanternGlow()] },
    { key: CHORE_KEYS.book, frames: [fromRows(BOOK)] },
    { key: CHORE_KEYS.basket, frames: [fromRows(BASKET)] },
    { key: CHORE_KEYS.scoop, frames: [fromRows(SCOOP)] },
    { key: CHORE_KEYS.eggs, frames: [fromRows(EGGS)] },
    { key: CHORE_KEYS.hay, frames: [fromRows(HAY)] },
    { key: CHORE_KEYS.stool, frames: [fromRows(STOOL)] },
    { key: CHORE_KEYS.pail, frames: [fromRows(PAIL)] },
    { key: CHORE_KEYS.brush, frames: [fromRows(BRUSH)] },
  ];
}
