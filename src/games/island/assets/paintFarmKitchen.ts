// Inside Old Tom's farmhouse, his side of the kitchen: the iron range with the stew on it, the blue
// dresser full of plates, and the worktable he cooks at. (Where everybody eats is in paintFarmTable.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { FARM } from './farmTones';
import { dab, INSIDE, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, iron, linen, clay, glaze, leaf, hearth } = ROOM;
const BRASS = PALETTE.gold;
const { blue, enamel, carrot, onion, tomato } = FARM;

/** 48×46 over 3×1: a black iron range in a stone recess, its fire aglow, the big pot and a kettle on it. */
function range(): PixelCanvas {
  const c = createPixelCanvas(48, 46);
  const rng = rngFor('farm range');
  // The stone recess, and the beam over it with its row of cups.
  fillRect(c, 1, 4, 46, 41, hearth.base);
  for (let row = 0; row < 7; row++) {
    for (let x = 1 - (row % 2) * 4; x < 47; x += 8) {
      const w = Math.min(8, 47 - x);
      const from = Math.max(1, x);
      const tone = rng.chance(0.3)
        ? hearth.light
        : rng.chance(0.3)
          ? lit(hearth.base, 0.93)
          : hearth.base;
      fillRect(c, from, 4 + row * 6, w - (from - x), 6, tone);
      fillRect(c, from, 4 + row * 6, w - (from - x), 1, hearth.light);
      fillRect(c, from, 9 + row * 6, w - (from - x), 1, hearth.dark);
      if (x + 7 > 1 && x + 7 < 47) fillRect(c, x + 7, 4 + row * 6, 1, 6, hearth.dark);
    }
  }
  fillRect(c, 7, 10, 34, 34, INSIDE.soot);
  fillRect(c, 8, 10, 32, 8, lit(hearth.dark, 0.62));
  board(c, 1, 3, 46, 5, walnut, rng);
  fillRect(c, 1, 8, 46, 1, walnut.outline);
  for (const [x, ramp] of [
    [10, glaze],
    [17, clay],
    [33, glaze],
  ] as const) {
    // prettier-ignore
    vessel(c, x, 10, 4, 4, ramp);
    setPixel(c, x + 1, 9, iron.light);
  }
  // The range: a hot plate, an oven door each side and the fire between them.
  fillRect(c, 5, 26, 38, 18, iron.base);
  fillRect(c, 4, 24, 40, 3, iron.light);
  fillRect(c, 4, 24, 40, 1, iron.highlight);
  fillRect(c, 4, 27, 40, 1, iron.dark);
  for (const x of [7, 30]) {
    fillRect(c, x, 29, 11, 11, iron.dark);
    fillRect(c, x + 1, 30, 9, 9, iron.base);
    fillRect(c, x + 1, 30, 9, 1, iron.light);
    fillRect(c, x + 2, 32, 7, 1, BRASS.base);
    setPixel(c, x + 2, 32, BRASS.highlight);
  }
  fillRect(c, 19, 29, 10, 11, iron.dark);
  // prettier-ignore
  stamp(c, 20, 30, ['........', '...m....', '..mm.m..', '.mmbmm..', '.mbbbmm.', 'dmbbbbmd', 'dmmbbmmd', 'dddddddd'], {
    d: PALETTE.fire.deep, m: PALETTE.fire.mid, b: PALETTE.fire.bright,
  });
  for (const x of [21, 24, 27]) fillRect(c, x, 29, 1, 10, iron.dark);
  fillRect(c, 5, 41, 38, 1, iron.light);
  fillRect(c, 5, 42, 38, 2, iron.dark);
  // The stew pot, enough for everybody, and a ladle in it.
  // prettier-ignore
  stamp(c, 16, 12, [
    '............l...',
    '...........l....',
    '..ksssssssls....',
    '.kssSsssSssssk..',
    'kkhhhbbbbbbbdkk.',
    'k.hhbbbbbbbbd.k.',
    '..hhbbbbbbbbd...',
    '..hhbbbbbbbbd...',
    '..hbbbbbbbbbd...',
    '..hbbbbbbbbdd...',
    '...bbbbbbbbd....',
    '....dddddd......',
  ], { l: linen.dark, k: iron.dark, h: enamel.light, b: enamel.base, d: enamel.dark, s: carrot.base, S: carrot.highlight });
  // A copper kettle beside it.
  // prettier-ignore
  stamp(c, 33, 15, ['...kk...', '..k..k..', '..hcc.c.', '.hcccdc.', 'hccccd..', 'hcccdd..', 'hccccd..', '.cccd...', '.dddd...'], {
    k: iron.dark, h: clay.highlight, c: clay.base, d: clay.dark,
  });
  rimAround(c);
  return c;
}

/** A plate stood on its edge, a ring round it: 8×8. */
function plate(c: PixelCanvas, x: number, y: number, ring: keyof typeof FARM): void {
  const tone = FARM[ring];
  fillShape(c, (px, py) => insideEllipse(px, py, x + 4, y + 4, 4, 4), linen.light);
  fillShape(c, (px, py) => insideEllipse(px, py, x + 4, y + 4, 3, 3), tone.base);
  fillShape(c, (px, py) => insideEllipse(px, py, x + 4, y + 4, 2.1, 2.1), linen.highlight);
  setPixel(c, x + 5, y + 6, linen.base);
}

/** 48×46 over 3×1: a dresser painted barn blue: plates, jugs and egg cups above, drawers and doors below. */
function dresser(): PixelCanvas {
  const c = createPixelCanvas(48, 46);
  const rng = rngFor('farm dresser');
  fillRect(c, 2, 3, 44, 24, lit(blue.dark, 0.72));
  for (const x of [2, 43]) upright(c, x, 3, 3, 24, blue, rng);
  plate(c, 7, 6, 'blue');
  plate(c, 16, 6, 'tomato');
  plate(c, 25, 6, 'blue');
  plate(c, 34, 6, 'tomato');
  board(c, 5, 14, 38, 2, blue, rng);
  fillRect(c, 5, 16, 38, 1, lit(blue.dark, 0.5));
  vessel(c, 7, 19, 6, 7, enamel);
  setPixel(c, 13, 21, enamel.base);
  setPixel(c, 13, 23, enamel.base);
  // Jars of pickles and jam under cloth lids.
  for (const [x, tone] of [
    [16, tomato],
    [22, leaf],
    [28, onion],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, 20, 4, 6, tone.base);
    fillRect(c, x, 20, 1, 6, tone.light);
    fillRect(c, x + 3, 20, 1, 6, tone.dark);
    fillRect(c, x, 19, 4, 1, linen.light);
    setPixel(c, x + 1, 22, linen.highlight);
  }
  // A bowl of this morning's eggs.
  dab(c, [[35, 21], [37, 20], [39, 21]], linen.highlight); // prettier-ignore
  fillRect(c, 34, 21, 7, 2, FARM.egg.base);
  dab(c, [[35, 21], [38, 21]], FARM.egg.highlight); // prettier-ignore
  fillRect(c, 33, 23, 9, 1, clay.light);
  fillRect(c, 34, 24, 7, 2, clay.base);
  // The top of the cupboard, two drawers and two doors.
  board(c, 1, 26, 46, 3, oak, rng);
  fillRect(c, 1, 29, 46, 1, oak.outline);
  fillRect(c, 2, 30, 44, 13, blue.base);
  for (const x of [4, 25]) {
    fillRect(c, x, 31, 19, 4, blue.outline);
    fillRect(c, x + 1, 31, 17, 3, blue.light);
    fillRect(c, x + 1, 33, 17, 1, blue.base);
    fillRect(c, x + 8, 32, 3, 1, BRASS.light);
    fillRect(c, x, 36, 19, 7, blue.outline);
    fillRect(c, x + 1, 36, 17, 6, blue.base);
    fillRect(c, x + 3, 37, 13, 4, blue.dark);
    fillRect(c, x + 3, 37, 13, 1, blue.outline);
    fillRect(c, x + 3, 40, 13, 1, blue.light);
  }
  for (const x of [21, 26]) setPixel(c, x, 39, BRASS.highlight);
  fillRect(c, 2, 43, 44, 2, blue.dark);
  board(c, 1, 1, 46, 3, blue, rng);
  fillRect(c, 2, 1, 44, 1, blue.highlight);
  rimAround(c);
  return c;
}

/** 64×28 over 4×1: a scrubbed worktable: a loaf, carrots being chopped, onions and a jug of milk. */
function worktable(): PixelCanvas {
  const c = createPixelCanvas(64, 28);
  const rng = rngFor('farm worktable');
  for (const x of [3, 57]) upright(c, x, 15, 4, 12, oak, rng);
  fillRect(c, 7, 15, 50, 5, oak.base);
  fillRect(c, 7, 19, 50, 1, oak.dark);
  for (const x of [14, 36]) {
    fillRect(c, x, 15, 14, 4, oak.outline);
    fillRect(c, x + 1, 15, 12, 3, oak.light);
    fillRect(c, x + 6, 16, 2, 1, BRASS.light);
  }
  fillRect(c, 7, 23, 50, 1, oak.light);
  fillRect(c, 7, 24, 50, 1, oak.dark);
  // A basket of potatoes on the shelf below.
  fillRect(c, 24, 19, 15, 5, PALETTE.heartwood.dark);
  for (let x = 24; x < 39; x += 2) fillRect(c, x, 19, 1, 5, PALETTE.heartwood.base);
  dab(c, [[25, 18], [28, 18], [31, 18], [34, 18], [37, 18]], PALETTE.heartwood.light); // prettier-ignore
  for (let i = 0; i < 3; i++) board(c, 1, 5 + i * 3, 62, 3, PALETTE.heartwood, rng);
  fillRect(c, 1, 14, 62, 1, PALETTE.heartwood.outline);
  // The loaf on a cloth.
  fillRect(c, 5, 8, 15, 4, linen.base);
  for (let x = 5; x < 20; x += 3) fillRect(c, x, 8, 1, 4, tomato.light);
  // prettier-ignore
  stamp(c, 6, 3, ['...hhhhhh...', '.hhlblblbbd.', 'hhbbbbbbbbdd', 'hbbbbbbbbbdd', '.bbbbbbbbdd.', '..dddddddd..'], {
    h: oak.highlight, l: linen.light, b: onion.base, d: oak.base,
  });
  // The board, carrots in slices, the rest of the bunch and the knife.
  fillRect(c, 24, 5, 19, 7, walnut.light);
  fillRect(c, 24, 5, 19, 1, walnut.highlight);
  fillRect(c, 24, 11, 19, 1, walnut.dark);
  for (const [x, y] of [
    [26, 7],
    [29, 8],
    [27, 9],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, y, 2, 2, carrot.base);
    setPixel(c, x, y, carrot.highlight);
  }
  fillRect(c, 33, 7, 6, 2, carrot.base);
  fillRect(c, 33, 7, 5, 1, carrot.light);
  fillRect(c, 39, 6, 3, 1, leaf.light);
  fillRect(c, 39, 8, 3, 1, leaf.base);
  fillRect(c, 32, 10, 6, 1, linen.highlight);
  fillRect(c, 38, 10, 3, 1, iron.dark);
  // Onions, and the milk.
  for (const [x, y] of [
    [46, 6],
    [49, 8],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, y, 4, 3, onion.base);
    fillRect(c, x, y, 2, 1, onion.highlight);
    fillRect(c, x + 3, y + 1, 1, 2, onion.dark);
    setPixel(c, x + 2, y - 1, onion.dark);
  }
  vessel(c, 55, 2, 5, 9, enamel);
  fillRect(c, 55, 2, 5, 1, linen.highlight);
  rimAround(c);
  return c;
}

export function paintFarmKitchenSprites(): SpriteSource[] {
  return [
    { key: 'farm_range', frames: [range()] },
    { key: 'farm_dresser', frames: [dresser()] },
    { key: 'farm_worktable', frames: [worktable()] },
  ];
}
