// The rest of the windmill's room: the rope and its bell, the ladder up to the cap, the bakery's handcart and
// its sacks, the sieve on its table, and the grain (with somebody small living behind it).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { FARM } from './farmTones';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, iron, clay } = ROOM;
const { tomato, straw, blue } = FARM;
const PINE = PALETTE.heartwood;
const BRASS = PALETTE.gold;

/** The rope itself is drawn apart from its pulley, so it can be pulled. */
export const ROPE_KEY = 'mill_rope_pull';
export const FLOUR_SACK_KEY = 'flour_sack';
export const MOTE_KEY = 'mill_mote';
export const MOUSE_KEY = 'mill_mouse';
/** Where the sacks stand on the cart (their lefts and their foot, from its top-left). */
export const CART_SACKS = { lefts: [7, 18, 29], foot: 15 } as const;
/** Where the mouse looks out from behind the grain (its left and its foot, from the sacks' top-left), and how far down it `hides`. */
export const MOUSE_AT = { left: 21, foot: 15, hides: 25 } as const;

/** 16×32 on the wall: a pulley under the beam, and a brass bell that says when a sack is full. */
function pulley(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  board(c, 3, 2, 10, 3, walnut, rngFor('mill pulley'));
  // prettier-ignore
  stamp(c, 5, 5, ['.iiii.', 'ihllki', 'ilkkli', 'illlki', '.iiii.'], {
    i: iron.base, h: iron.highlight, l: iron.light, k: INSIDE.soot,
  });
  // prettier-ignore
  stamp(c, 1, 13, ['.b...', 'hbbd.', 'hbbbd', 'bbbbd', '..k..'], {
    h: BRASS.highlight, b: BRASS.base, d: BRASS.dark, k: iron.base,
  });
  fillRect(c, 2, 5, 1, 8, iron.light);
  rimAround(c);
  return c;
}

/** 16×32: the rope, hanging, with a red grip. */
function rope(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  for (let y = 8; y < 22; y++) {
    fillRect(c, 7, y, 2, 1, y % 3 === 0 ? straw.dark : straw.light);
    if (y % 3 === 1) setPixel(c, 8, y, straw.base);
  }
  // prettier-ignore
  stamp(c, 6, 21, ['hrrd', 'hrrd', 'rrrd', 'hrrd', '.ss.', 's.s.'], {
    h: tomato.highlight, r: tomato.base, d: tomato.dark, s: straw.base,
  });
  rimAround(c);
  return c;
}

/** 16×47: a ladder, up through the ceiling. */
function ladder(): PixelCanvas {
  const c = createPixelCanvas(16, 47);
  const rng = rngFor('mill ladder');
  fillRect(c, 2, 0, 12, 4, INSIDE.case);
  for (let y = 7; y < 45; y += 6) board(c, 3, y, 10, 2, oak, rng);
  for (const x of [2, 12]) upright(c, x, 0, 2, 46, PINE, rng);
  rimAround(c);
  return c;
}

/** 48×30 over 3×1: the handcart, lettered for the bakery. */
function cart(): PixelCanvas {
  const c = createPixelCanvas(48, 30);
  const rng = rngFor('flour cart');
  // The shafts, out to the right, and a prop under them.
  board(c, 38, 18, 9, 2, oak, rng);
  fillRect(c, 44, 20, 1, 8, oak.dark);
  // The bed, its near side painted blue with an ear of wheat.
  fillRect(c, 4, 13, 36, 4, INSIDE.case);
  board(c, 3, 12, 38, 2, PINE, rng);
  board(c, 3, 17, 38, 4, blue, rng);
  board(c, 3, 21, 38, 3, blue, rng);
  // prettier-ignore
  stamp(c, 24, 18, ['.w.w.w...', 'wwwwwwwww', '.w.w.w...'], { w: straw.light });
  // The wheel.
  // prettier-ignore
  stamp(c, 7, 16, [
    '...iiiiii...', '..iooooooi..', '.ioo.hh.ooi.', 'ioo..hh..ooi', 'io...hh...oi', 'iohhhkkhhhoi',
    'iohhhkkhhhoi', 'io...hh...oi', 'ioo..hh..ooi', '.ioo.hh.ooi.', '..iooooooi..', '...iiiiii...',
  ], { i: iron.light, o: oak.light, h: PINE.light, k: iron.highlight });
  rimAround(c);
  return c;
}

/** 12×14: a sack of flour, tied with red string, dusty at the top. */
function flourSack(): PixelCanvas {
  const c = createPixelCanvas(12, 14);
  // prettier-ignore
  stamp(c, 1, 1, [
    '..hl.lb...', '...lbb....', '...rrr....', '..hllbb...', '.hlllbbb..', 'hllllllbbd',
    'hllwwwlbbd', 'hllwwwlbbd', 'hllllllbbd', 'hlllllbbbd', '.lllllbbd.', '.bbbbbdd..',
  ], { h: linen.highlight, l: linen.light, b: linen.base, d: linen.dark, r: tomato.base, w: straw.base });
  rimAround(c);
  return c;
}

/** 32×26 over 2×1: the sieve, a scoop and a bowl of the finest. */
function sieveTable(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const rng = rngFor('sieve table');
  for (const x of [3, 26]) upright(c, x, 15, 3, 10, oak, rng);
  board(c, 1, 11, 30, 3, PINE, rng);
  board(c, 1, 14, 30, 2, oak, rng);
  // prettier-ignore
  stamp(c, 3, 5, ['..hhhhhhhh..', '.hwfwfwfwfo.', 'hwfwfwfwfwfo', 'hooooooooooo', '.oodooodood.', '..dddddddd..'], {
    h: oak.highlight, o: oak.light, d: oak.dark, w: linen.highlight, f: linen.dark,
  });
  vessel(c, 21, 7, 8, 5, clay);
  fillRect(c, 22, 5, 6, 2, linen.highlight);
  fillRect(c, 23, 4, 3, 1, linen.light);
  // prettier-ignore
  stamp(c, 15, 9, ['iii.', 'iihw', '.ii.'], { i: iron.highlight, h: iron.light, w: oak.light });
  dab(c, [[16, 12], [19, 12], [5, 12], [27, 13], [12, 13]], linen.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

/** 32×26 over 2×1: three plump sacks of grain, one open, one nibbled. */
function grainSacks(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const jute = { o: hexToRgba('#7a5a34'), d: hexToRgba('#a27c48'), b: hexToRgba('#c49c62'), l: hexToRgba('#dbb87e'), h: hexToRgba('#efd6a2'), g: straw.light, s: straw.base }; // prettier-ignore
  // prettier-ignore
  const tied = [
    '....lb.bd.....', '.....bbd......', '.....ooo......', '....hlbbd.....', '..hhllbbbdd...', '.hhllllbbbddd.',
    'hhlllllbbbbddd', 'hllllllbbbbddd', 'hllbllllbbbddd', 'hlllllllbbbddd', 'hlllllblbbbddd', 'hlllllllbbbddd',
    '.llllllbbbddd.', '.bbbbbbbdddd..',
  ];
  // prettier-ignore
  const open = [
    '...sgggsgs....', '.hgsggsgggsd..', 'hllssgsgsslbd.', 'hhllllllllbbdd', 'hllllllbbbbddd', 'hlblllllbbbddd',
    'hlllllllbbbddd', 'hllllllbbbbddd', 'hlllblllbbbddd', '.lllllllbbddd.', '.bbbbbbbdddd..',
  ];
  stamp(c, 9, 2, tied, jute);
  stamp(c, 1, 11, tied.slice(0, 14), jute);
  stamp(c, 17, 14, open, jute);
  dab(c, [[15, 24], [16, 23], [30, 24]], straw.light); // prettier-ignore
  rimAround(c);
  return c;
}

/** 10×9: a mouse, ears first. */
function mouse(): PixelCanvas {
  const c = createPixelCanvas(10, 9);
  // prettier-ignore
  stamp(c, 1, 1, ['pg....gp', 'ggg..ggg', '.gggggg.', '.gkggkg.', '.ggggggn', '..wwwg..', '..gggg..'], {
    g: hexToRgba('#a99a90'), p: hexToRgba('#f0b8b0'), k: hexToRgba('#2a2028'), w: hexToRgba('#efe6dc'), n: hexToRgba('#e88c90'),
  });
  rimAround(c);
  return c;
}

function mote(): PixelCanvas {
  const c = createPixelCanvas(1, 1);
  setPixel(c, 0, 0, hexToRgba('#fff6d8'));
  return c;
}

/** 48×16 on the floor before the stones: spilt flour, and where somebody small walked through it. */
function spill(): PixelCanvas {
  const c = createPixelCanvas(48, 16);
  const rng = rngFor('flour spill');
  for (let i = 0; i < 90; i++) {
    const round = rng.range(0, Math.PI * 2);
    const out = Math.sqrt(rng.range(0, 1));
    const x = Math.round(24 + Math.cos(round) * out * 19);
    const y = Math.round(6 + Math.sin(round) * out * 5);
    fillRect(c, x, y, out < 0.5 ? 2 : 1, 1, out < 0.6 ? linen.light : linen.base);
  }
  for (let i = 0; i < 6; i++) dab(c, [[8 - i, 10 + (i % 2)], [30 + i * 3, 12 + (i % 2)]], linen.light); // prettier-ignore
  return c;
}

export function paintMillRoomSprites(): SpriteSource[] {
  return [
    { key: 'flour_spill', frames: [spill()] },
    { key: 'mill_rope', frames: [pulley()] },
    { key: ROPE_KEY, frames: [rope()] },
    { key: 'mill_ladder', frames: [ladder()] },
    { key: 'flour_cart', frames: [cart()] },
    { key: FLOUR_SACK_KEY, frames: [flourSack()] },
    { key: 'sieve_table', frames: [sieveTable()] },
    { key: 'grain_sacks', frames: [grainSacks()] },
    { key: MOUSE_KEY, frames: [mouse()] },
    { key: MOTE_KEY, frames: [mote()] },
  ];
}
