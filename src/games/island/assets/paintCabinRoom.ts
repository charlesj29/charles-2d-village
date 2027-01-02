// The rest of Bram's cabin: a bed of whole logs under a brown wool blanket with ears, the iron stove, the
// firewood, the snowshoes, a knitted bear on the floor, the rocking chair, and a game of draughts for one.
// (The carvings are in paintCarvings.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { FARM } from './farmTones';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { dab, INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, iron, leaf } = ROOM;
const { blue, tomato, straw } = FARM;
const PINE = PALETTE.heartwood;
const WOOL = {
  dark: hexToRgba('#5c3a22'),
  base: hexToRgba('#7c5232'),
  light: hexToRgba('#99693f'),
  highlight: hexToRgba('#b98a58'),
  snout: hexToRgba('#d9b584'),
} as const;

export const STOVE_BLAZE_KEY = 'stove_blaze';
export const STOVE_FRAMES = 4;
/** The stove's little window (from its top-left): the fire shows through it. */
const STOVE_MOUTH = { x: 9, y: 31, w: 10, h: 6 } as const;
/** The kettle's spout, for its steam (from the stove's left and its foot). */
export const KETTLE_SPOUT = { x: 24, up: 27 } as const;

/** A log seen from its end: pale wood, a ring or two, bark round it. */
function logEnd(c: PixelCanvas, cx: number, cy: number, r: number): void {
  fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, r + 0.4, r + 0.4), walnut.base);
  fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, r - 0.7, r - 0.7), PINE.light);
  fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, r - 1.7, r - 1.7), PINE.base);
  setPixel(c, Math.round(cx), Math.round(cy), PINE.dark);
  setPixel(c, Math.round(cx - r / 2), Math.round(cy - r / 2), PINE.highlight);
}

/** 32×40 over 2×2. */
function logBed(): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  const rng = rngFor('log bed');
  for (const y of [1, 5, 9]) board(c, 3, y, 26, 4, oak, rng);
  for (const x of [0, 28]) upright(c, x, 2, 4, 36, walnut, rng);
  logEnd(c, 2, 2, 2.4);
  logEnd(c, 29, 2, 2.4);
  fillRect(c, 4, 12, 24, 8, linen.dark);
  fillShape(
    c,
    (x, y) => Math.pow(Math.abs(x - 15.5) / 10, 4) + Math.pow(Math.abs(y - 14.5) / 3.6, 4) <= 1,
    linen.light,
  );
  fillRect(c, 7, 17, 18, 1, linen.base);
  // The blanket: thick brown wool in rows of stitches, two round ears over the top of it.
  for (const x of [8, 23]) {
    fillShape(c, (px, py) => insideEllipse(px, py, x, 19, 3, 2.8), WOOL.base);
    fillShape(c, (px, py) => insideEllipse(px, py, x, 19.5, 1.4, 1.4), WOOL.snout);
  }
  for (let y = 20; y < 37; y++) {
    for (let x = 4; x < 28; x++) {
      const stitch = (x + (y % 4 < 2 ? 0 : 1)) % 3;
      const tone = stitch === 0 ? WOOL.light : stitch === 1 ? WOOL.base : lit(WOOL.base, 0.9);
      setPixel(c, x, y, lit(tone, y > 34 ? 0.78 : x < 6 ? 1.1 : x > 25 ? 0.8 : 1));
    }
  }
  // Its face, asleep.
  fillShape(c, (x, y) => insideEllipse(x, y, 15.5, 28, 4, 2.8), WOOL.snout);
  // prettier-ignore
  stamp(c, 9, 23, ['k..k......k..k', '.kk........kk.'], { k: walnut.outline });
  // prettier-ignore
  stamp(c, 14, 26, ['kkkk', '.kk.'], { k: walnut.outline });
  board(c, 3, 36, 26, 3, walnut, rng);
  rimAround(c);
  return c;
}

/** 32×46 over 2×1: a round-shouldered iron stove on stubby legs, its pipe up the wall, the kettle on top. */
function stove(frame: number, blazing: boolean): PixelCanvas {
  const c = createPixelCanvas(32, 46);
  if (!blazing) {
    // The pipe, with a collar where it meets the stove.
    fillRect(c, 10, 0, 5, 22, iron.base);
    fillRect(c, 10, 0, 1, 22, iron.light);
    fillRect(c, 14, 0, 1, 22, iron.dark);
    for (const y of [7, 19]) fillRect(c, 9, y, 7, 2, iron.light);
    // The body.
    fillRect(c, 4, 24, 24, 17, iron.base);
    fillRect(c, 3, 22, 26, 3, iron.light);
    fillRect(c, 3, 22, 26, 1, iron.highlight);
    fillRect(c, 4, 25, 1, 16, iron.light);
    fillRect(c, 26, 25, 2, 16, iron.dark);
    fillRect(c, 3, 40, 26, 2, iron.light);
    for (const x of [5, 24]) fillRect(c, x, 42, 3, 3, iron.dark);
    // Its door: brass hinges and a brass knob, a fir tree cast in the iron beside it.
    fillRect(c, 7, 28, 14, 11, iron.dark);
    fillRect(c, 7, 28, 14, 1, iron.highlight);
    dab(c, [[7, 30], [7, 36], [20, 33], [20, 34]], PALETTE.gold.light); // prettier-ignore
    // prettier-ignore
    stamp(c, 22, 29, ['.i.', 'iii', '.i.', 'iii', '.i.'], { i: iron.highlight });
    // The kettle.
    // prettier-ignore
    stamp(c, 16, 13, ['...kkk...', '..k...k..', '..rrrrr..', '.rhrrrrd.', 'rhrrrrrdr', 'rrrrrrrdr', 'rrrrrrrd.', '.rrrrrd..', '.ddddd...'], {
      k: iron.highlight, r: blue.light, h: blue.highlight, d: blue.base,
    });
  }
  const { fire } = PALETTE;
  const { x, y, w, h } = STOVE_MOUTH;
  if (!blazing) fillRect(c, x, y, w, h, INSIDE.soot);
  const foot = y + h;
  for (let i = 0; i < 4; i++) {
    const tall = blazing ? 4 + ((frame + i * 2) % 3) : 1 + ((frame + i) % 2);
    const left = x + 1 + i * 2;
    fillRect(c, left, foot - tall, 2, tall, fire.deep);
    fillRect(c, left, foot - Math.ceil(tall * 0.7), 2, Math.ceil(tall * 0.7), fire.mid);
    fillRect(
      c,
      left + (i % 2),
      foot - Math.ceil(tall * 0.4),
      1,
      Math.ceil(tall * 0.4),
      fire.bright,
    );
  }
  if (!blazing) {
    fillRect(c, x, foot - 1, w, 1, fire.deep);
    for (const bar of [x + 2, x + 5, x + 8]) fillRect(c, bar, y, 1, h - 2, iron.base);
    rimAround(c);
  }
  return c;
}

/** 32×26 over 2×1: split logs between two posts, and a hatchet left in the top one. */
function logStack(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  const rng = rngFor('log stack');
  for (const [y, from] of [[21, 5], [16, 7], [11, 5]] as const) for (let x = from; x < 28; x += 5) logEnd(c, x, y, 2.5 + rng.range(0, 0.4)); // prettier-ignore
  for (const x of [0, 29]) upright(c, x, 6, 3, 19, oak, rng);
  // prettier-ignore
  stamp(c, 11, 1, ['..iii....', '.iihwwwww', '.iiiwwwww', '..ii.....', '..i......'], { i: iron.highlight, h: linen.light, w: PINE.base });
  rimAround(c);
  return c;
}

/** 16×32 on the wall: a pair of snowshoes side by side, laced, with red straps and their tails down. */
function snowshoes(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  for (const cx of [4, 11.5]) {
    const inside = (x: number, y: number): boolean =>
      y < 11
        ? insideEllipse(x, y, cx, 10.5, 3.4, 7.5)
        : Math.abs(x - cx) <= 3.4 * (1 - Math.pow((y - 11) / 13, 1.6)) + 0.1 && y < 24;
    for (let y = 2; y < 29; y++) {
      for (let x = 0; x < 16; x++) {
        if (!inside(x, y)) {
          if (y >= 23 && Math.abs(x - cx) < 0.6) setPixel(c, x, y, oak.base);
          continue;
        }
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1);
        const net = (x + y) % 2 === 0 ? linen.light : walnut.base;
        setPixel(c, x, y, rim ? (x < cx ? oak.highlight : oak.light) : net);
      }
    }
    fillRect(c, Math.round(cx - 2), 12, 4, 2, tomato.base);
    fillRect(c, Math.round(cx - 2), 12, 4, 1, tomato.light);
    setPixel(c, Math.round(cx), 1, iron.highlight);
  }
  rimAround(c);
  return c;
}

/** 48×32 on the floor: a bear, knitted, lying on its front with its arms out. It is very pleased. */
function bearRug(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const body = (x: number, y: number): boolean =>
    insideEllipse(x, y, 27, 16, 13, 9) ||
    insideEllipse(x, y, 11, 16, 8, 7) ||
    insideEllipse(x, y, 19, 5.5, 4.5, 4.5) ||
    insideEllipse(x, y, 19, 26.5, 4.5, 4.5) ||
    insideEllipse(x, y, 38, 7, 5, 4.5) ||
    insideEllipse(x, y, 38, 25, 5, 4.5) ||
    insideEllipse(x, y, 42, 16, 3, 3) ||
    insideEllipse(x, y, 10, 8.5, 3, 3) ||
    insideEllipse(x, y, 10, 23.5, 3, 3);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 48; x++) {
      if (!body(x, y)) continue;
      const edge = !body(x - 1, y) || !body(x + 1, y) || !body(x, y - 1) || !body(x, y + 1);
      const row = (y + (x % 2)) % 3;
      setPixel(
        c,
        x,
        y,
        edge ? WOOL.dark : row === 0 ? WOOL.light : row === 1 ? WOOL.base : lit(WOOL.base, 0.93),
      );
    }
  }
  fillShape(c, (x, y) => insideEllipse(x, y, 28, 16, 7.5, 5), WOOL.highlight);
  for (let x = 21; x < 36; x += 2)
    for (let y = 12; y < 21; y += 3)
      if (insideEllipse(x, y, 28, 16, 7, 4.5)) setPixel(c, x, y, WOOL.snout);
  // The face, turned to the left: a snout, a nose, two eyes and a smile.
  fillShape(c, (x, y) => insideEllipse(x, y, 6.5, 16, 3, 3.4), WOOL.snout);
  // prettier-ignore
  stamp(c, 3, 14, ['.kk', 'kkk', 'kkk', '.kk'], { k: walnut.outline });
  dab(c, [[12, 12], [12, 20], [11, 12], [11, 20]], walnut.outline); // prettier-ignore
  dab(c, [[12, 11], [12, 19]], linen.light); // prettier-ignore
  for (const [x, y] of [[10, 8], [10, 23]] as const) dab(c, [[x, y], [x + 1, y], [x, y + 1]], WOOL.snout); // prettier-ignore
  // A red scarf, since somebody had wool left.
  for (let y = 9; y < 24; y++) {
    setPixel(c, 17, y, y % 3 === 0 ? tomato.dark : tomato.base);
    setPixel(c, 18, y, y % 3 === 1 ? tomato.light : tomato.base);
  }
  return c;
}

/** 16×24 over 1×1: a rocking chair, facing left, a plaid rug over its back. */
function rockingChair(): PixelCanvas {
  const c = createPixelCanvas(16, 24);
  const rng = rngFor('rocking chair');
  for (const x of [3, 11]) upright(c, x, 2, 2, 11, oak, rng);
  board(c, 2, 1, 12, 3, oak, rng);
  for (const x of [6, 9]) fillRect(c, x, 4, 1, 8, oak.base);
  fillRect(c, 2, 11, 12, 3, PALETTE.teal.base);
  fillRect(c, 2, 11, 12, 1, PALETTE.teal.light);
  fillRect(c, 2, 14, 12, 2, oak.base);
  for (const x of [3, 11]) fillRect(c, x, 16, 2, 5, oak.base);
  // The rockers: up at both ends.
  fillRect(c, 2, 21, 12, 2, oak.light);
  fillRect(c, 3, 22, 10, 1, oak.dark);
  dab(c, [[1, 20], [0, 19], [14, 20], [15, 19]], oak.light); // prettier-ignore
  // prettier-ignore
  stamp(c, 8, 1, ['rgrgr', 'gwgwg', 'rgrgr', 'gwgwg', 'rgrgr', 'gwgwg', 'r.r.r'], { r: tomato.base, g: tomato.dark, w: straw.light });
  rimAround(c);
  return c;
}

/** 32×24 over 2×1: a half-log table, a draughtboard, and a mug at either side of it. */
function table(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const rng = rngFor('bram table');
  for (const x of [4, 24]) upright(c, x, 14, 4, 9, walnut, rng);
  board(c, 1, 6, 30, 3, PINE, rng);
  board(c, 1, 9, 30, 3, PINE, rng);
  board(c, 0, 12, 32, 3, walnut, rng);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x++) setPixel(c, 10 + x, 6 + y, (Math.floor(x / 2) + y) % 2 ? walnut.dark : linen.base); // prettier-ignore
  fillRect(c, 10, 11, 12, 1, walnut.light);
  dab(c, [[12, 7], [16, 6], [18, 8]], tomato.light); // prettier-ignore
  dab(c, [[13, 9], [17, 10], [20, 9]], linen.highlight); // prettier-ignore
  for (const [x, ramp] of [
    [3, leaf],
    [25, tomato],
  ] as const) {
    vessel(c, x, 5, 4, 5, ramp);
    fillRect(c, x + 1, 5, 2, 1, walnut.outline);
    setPixel(c, x + 4, 7, ramp.dark);
  }
  rimAround(c);
  return c;
}

export function paintCabinRoomSprites(): SpriteSource[] {
  const loop = (blazing: boolean): PixelCanvas[] =>
    Array.from({ length: STOVE_FRAMES }, (_, i) => stove(i, blazing));
  return [
    { key: 'log_bed', frames: [logBed()] },
    { key: 'iron_stove', frames: loop(false) },
    { key: STOVE_BLAZE_KEY, frames: loop(true) },
    { key: 'log_stack', frames: [logStack()] },
    { key: 'snowshoes', frames: [snowshoes()] },
    { key: 'bear_rug', frames: [bearRug()] },
    { key: 'rocking_chair', frames: [rockingChair()] },
    { key: 'bram_table', frames: [table()] },
  ];
}
