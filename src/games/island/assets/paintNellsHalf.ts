// Inside Poppy and Nell's house, Nell's half: the brooms in order of size, the map with a pin for everybody,
// a bed without a crease in it, the lanterns on their bench, and the box for lost things.
// (Poppy's half is in paintJungle.ts.)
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

const { oak, walnut, linen, iron, glaze } = ROOM;
const { blue, tomato, straw, enamel } = FARM;
const BRASS = PALETTE.gold;
const PINE = PALETTE.heartwood;

export const LANTERN_FLAMES_KEY = 'lantern_flames';
/** The lanterns on the bench: the left of each, and the foot they all stand on (from the bench's top-left). */
const LANTERNS = [5, 20, 35] as const;
const LANTERN_FOOT = 22;

/** 32×44 over 2×1: four brooms, largest to smallest, each on its peg, and a dustpan. */
function brooms(): PixelCanvas {
  const c = createPixelCanvas(32, 44);
  const rng = rngFor('broom rack');
  board(c, 1, 6, 30, 4, walnut, rng);
  const BROOMS = [
    { x: 4, top: 1, foot: 42, wide: 7 },
    { x: 12, top: 4, foot: 38, wide: 6 },
    { x: 19, top: 7, foot: 32, wide: 5 },
    { x: 25, top: 9, foot: 25, wide: 3 },
  ] as const;
  for (const { x, top, foot, wide } of BROOMS) {
    const brush = Math.round(wide * 1.3) + 2;
    fillRect(c, x, top, 2, foot - brush - top, PINE.light);
    fillRect(c, x + 1, top, 1, foot - brush - top, PINE.dark);
    setPixel(c, x, top, PINE.highlight);
    dab(c, [[x - 1, 9], [x + 2, 9]], iron.light); // prettier-ignore
    const left = x + 1 - Math.ceil(wide / 2);
    for (let row = 0; row < brush; row++) {
      const spread = Math.round((row / brush) * 2) - 1;
      const [from, width] = [left - Math.max(0, spread), wide + Math.max(0, spread) * 2];
      for (let i = 0; i < width; i++) {
        const tone =
          (i + (row > 3 ? 1 : 0)) % 3 === 0 ? straw.dark : i < width / 2 ? straw.light : straw.base;
        setPixel(c, from + i, foot - brush + row, tone);
      }
    }
    fillRect(c, left, foot - brush + 2, wide, 1, tomato.base);
  }
  // The dustpan, blue enamel, on its own little hook.
  // prettier-ignore
  stamp(c, 22, 31, ['...kk...', '...bb...', '...bb...', 'hbbbbbbd', 'hbbbbbbd', 'hbbbbbbd', 'hbbbbbbd', 'eeeeeeee'], {
    k: iron.light, h: blue.highlight, b: blue.light, d: blue.base, e: enamel.base,
  });
  rimAround(c);
  return c;
}

/** 32×28 on the wall over 2×1: the island, drawn by hand, and pins with coloured heads. */
function map(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  const sea = hexToRgba('#a9d3de');
  const paper = PALETTE.paper;
  board(c, 1, 2, 30, 2, walnut, rngFor('map rail'));
  fillRect(c, 2, 4, 28, 20, paper.base);
  fillRect(c, 3, 5, 26, 18, sea);
  const isle = (x: number, y: number, grow = 0): boolean =>
    insideEllipse(x, y, 15, 13.5, 11 + grow, 7.4 + grow) ||
    insideEllipse(x, y, 20, 10.5, 7 + grow, 5 + grow);
  fillShape(c, (x, y) => isle(x, y, 1), hexToRgba('#ecd9a6'));
  fillShape(c, (x, y) => isle(x, y), hexToRgba('#9ccb78'));
  // The lake, the brook, the paths; the wood in the corner; houses no bigger than a fingernail.
  fillShape(c, (x, y) => insideEllipse(x, y, 12, 17, 3.6, 2), hexToRgba('#6fb3cf'));
  dab(c, [[13, 14], [13, 13], [14, 12], [14, 11], [15, 10], [15, 9]], hexToRgba('#6fb3cf')); // prettier-ignore
  dab(c, [[16, 15], [17, 14], [18, 14], [19, 13], [20, 13], [21, 12], [22, 12], [17, 16], [18, 17]], hexToRgba('#d8b07a')); // prettier-ignore
  dab(c, [[6, 11], [8, 10], [7, 13], [9, 12], [10, 9], [5, 14]], hexToRgba('#4f8f4a')); // prettier-ignore
  dab(c, [[18, 11], [20, 10], [23, 10], [22, 14]], tomato.light); // prettier-ignore
  dab(c, [[18, 12], [20, 11], [23, 11], [22, 15]], linen.light); // prettier-ignore
  // The compass rose, and a small sea monster, for honesty.
  dab(c, [[26, 19], [26, 20], [26, 21], [25, 20], [27, 20]], walnut.base); // prettier-ignore
  dab(c, [[4, 20], [5, 19], [6, 20], [7, 19], [8, 20]], blue.base); // prettier-ignore
  for (const [x, y, tone] of [
    [18, 9, tomato.base],
    [24, 9, BRASS.light],
    [8, 9, blue.base],
    [14, 16, tomato.base],
    [21, 15, hexToRgba('#8a5ab0')],
  ] as const) {
    fillRect(c, x, y, 2, 2, tone);
    setPixel(c, x, y, lit(tone, 1.35));
  }
  fillRect(c, 2, 23, 28, 1, paper.line);
  board(c, 1, 24, 30, 2, walnut, rngFor('map rail 2'));
  rimAround(c);
  return c;
}

/** 32×40 over 2×2: a bed so well made that the stripes line up. */
function neatBed(): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  const rng = rngFor('neat bed');
  for (let x = 4; x < 28; x += 4) upright(c, x, 4, 4, 9, blue, rng);
  board(c, 3, 2, 26, 3, blue, rng);
  for (const x of [1, 28]) {
    upright(c, x, 2, 3, 37, blue, rng);
    fillRect(c, x, 0, 3, 2, blue.highlight);
  }
  fillRect(c, 4, 11, 24, 10, linen.base);
  // The pillow: square, plumped, with one blue button.
  fillRect(c, 7, 11, 18, 7, linen.light);
  fillRect(c, 7, 11, 18, 1, linen.highlight);
  fillRect(c, 7, 17, 18, 1, linen.dark);
  fillRect(c, 24, 12, 1, 6, linen.dark);
  setPixel(c, 16, 14, blue.base);
  // The turned-down sheet and the striped blanket, straight as rulers.
  fillRect(c, 4, 20, 24, 3, linen.highlight);
  fillRect(c, 4, 22, 24, 1, linen.dark);
  for (let y = 23; y < 37; y++) {
    for (let x = 4; x < 28; x++) {
      const stripe = (x - 4) % 8;
      const tone =
        stripe < 4 ? blue.light : stripe === 5 || stripe === 6 ? tomato.light : linen.base;
      setPixel(c, x, y, lit(tone, y > 34 ? 0.8 : x < 6 ? 1.08 : x > 25 ? 0.84 : 1));
    }
  }
  board(c, 3, 36, 26, 3, blue, rng);
  // (Her slippers are at the foot, toes out.)
  rimAround(c);
  return c;
}

/** One brass lantern, 8 wide and 13 tall, its glass clean enough to see the wick. */
function lantern(c: PixelCanvas, x: number, foot: number): void {
  // prettier-ignore
  stamp(c, x, foot - 13, [
    '..kkkk..', '.k....k.', '..hbbd..', '.hbbbbd.', '.gggggg.', 'igsgggii', 'igsgggii', 'igggwgii',
    'igggwgii', '.gggggg.', '.hbbbbd.', 'hbbbbbbd',
  ].map((row) => row.slice(0, 8)), {
    k: iron.light, h: BRASS.highlight, b: BRASS.base, d: BRASS.dark, i: iron.base,
    g: glaze.highlight, s: linen.highlight, w: walnut.dark,
  });
}

/** 48×34 over 3×1: three lanterns on a scrubbed bench, a rag and the polish. */
function lanternBench(): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  const rng = rngFor('lantern bench');
  fillRect(c, 5, 27, 38, 5, INSIDE.case);
  for (const x of [3, 42]) upright(c, x, 24, 3, 9, oak, rng);
  board(c, 6, 29, 36, 2, oak, rng);
  board(c, 1, 20, 46, 3, oak, rng);
  board(c, 1, 23, 46, 2, oak, rng);
  for (const x of LANTERNS) lantern(c, x, LANTERN_FOOT);
  // prettier-ignore
  stamp(c, 14, 18, ['.ww..', 'wrwww', 'wwwrw', '.wwww'], { w: linen.light, r: tomato.light });
  vessel(c, 29, 17, 5, 5, tomato);
  fillRect(c, 29, 17, 5, 1, BRASS.light);
  // Two more waiting underneath, still dull.
  // prettier-ignore
  for (const x of [12, 26]) stamp(c, x, 24, ['.iii.', 'i...i', '.kkk.', 'kgggk', 'kkkkk'], { i: iron.base, k: iron.light, g: iron.highlight });
  rimAround(c);
  return c;
}

/** 48×34: the three flames and the light in their glass, over the bench once they are lit. */
function flames(frame: number): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  const { fire } = PALETTE;
  LANTERNS.forEach((x, i) => {
    const tall = (frame + i) % 3 === 0;
    fillRect(c, x + 2, LANTERN_FOOT - 8, 4, 4, hexToRgba('#ffdf8a'));
    fillRect(c, x + 1, LANTERN_FOOT - 9, 6, 1, hexToRgba('#ffd070'));
    fillRect(c, x + 1, LANTERN_FOOT - 4, 6, 1, hexToRgba('#f4b04c'));
    fillRect(c, x + 3, LANTERN_FOOT - (tall ? 8 : 7), 2, tall ? 4 : 3, fire.bright);
    fillRect(c, x + 3, LANTERN_FOOT - 5, 2, 1, fire.mid);
    setPixel(c, x + 3 + (frame % 2), LANTERN_FOOT - 7, hexToRgba('#fffbe0'));
  });
  return c;
}

/** 32×24 over 2×1: a crate with a label on it, and what people have left behind sticking out. */
function lostBox(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const rng = rngFor('lost box');
  fillRect(c, 3, 8, 26, 4, INSIDE.case);
  // A mitten, an umbrella's crook, a hat, a kite's tail.
  // prettier-ignore
  stamp(c, 5, 2, ['.rrr..', 'rrrrr.', 'rrrrrr', 'rrrrr.', 'wwwww.', 'wrwrw.', 'rrrrr.'], { r: tomato.base, w: linen.light });
  // prettier-ignore
  stamp(c, 13, 0, ['.oo.', 'o..o', '...o', '...o', '...o', '...o', '...o', '...o', '...o'], { o: oak.light });
  // prettier-ignore
  stamp(c, 18, 3, ['...ssss..', '..sSSSss.', '..bbbbbb.', 'ssssssssS', '.sSSsSSs.', '...ss....'], { s: straw.base, S: straw.light, b: blue.base });
  for (const y of [10, 14, 18]) board(c, 2, y, 28, 4, PINE, rng);
  for (const x of [2, 27]) upright(c, x, 9, 3, 14, oak, rng);
  // Its label, in capitals.
  fillRect(c, 9, 13, 14, 6, PALETTE.paper.base);
  fillRect(c, 9, 18, 14, 1, PALETTE.paper.line);
  // prettier-ignore
  stamp(c, 10, 14, ['k.kkk..kkkkk', 'k.k.k.kk..k.', 'k.k.k...k.k.', 'kkkkk.kk..k.'], { k: walnut.outline });
  rimAround(c);
  return c;
}

export const FLAME_FRAMES = 3;

export function paintNellsHalfSprites(): SpriteSource[] {
  return [
    { key: 'broom_rack', frames: [brooms()] },
    { key: 'village_map', frames: [map()] },
    { key: 'neat_bed', frames: [neatBed()] },
    { key: 'lantern_bench', frames: [lanternBench()] },
    { key: LANTERN_FLAMES_KEY, frames: Array.from({ length: FLAME_FRAMES }, (_, i) => flames(i)) },
    { key: 'lost_box', frames: [lostBox()] },
  ];
}
