// Inside Poppy and Nell's house, Poppy's half: seedlings under the window, the pot that is yours, ferns in
// baskets, a hammock where the bed was, and pots that have outgrown themselves; and the chalk line between the
// two halves, with the table that stands on it. (Nell's half is in paintNellsHalf.ts.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { POT_STAGES } from '../core/content/gardenerHouse';
import { FARM } from './farmTones';
import { fillShape, insideEllipse, stamp } from './paint';
import { frond, leaf } from './paintGrowing';
import { PALETTE } from './palette';
import { dab, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf: green, clay, glaze } = ROOM;
const { blue, tomato, straw } = FARM;
const PINE = PALETTE.heartwood;
/** A second green, yellower, so leaf shows up against leaf. */
const LIME = {
  outline: hexToRgba('#35501c'),
  dark: hexToRgba('#4f7a2c'),
  base: hexToRgba('#74a83c'),
  light: hexToRgba('#9ccb54'),
  highlight: hexToRgba('#c8e884'),
} as const;
/** And one that is nearly blue. */
const SEA_GREEN = {
  outline: hexToRgba('#123a38'),
  dark: hexToRgba('#1f5c54'),
  base: hexToRgba('#358474'),
  light: hexToRgba('#5cac94'),
  highlight: hexToRgba('#94d4b8'),
} as const;

export const POT_PLANT_KEY = 'pot_plant';

/** A clay pot with a rim, its saucer, and dark earth in the top. */
function clayPot(c: PixelCanvas, x: number, y: number, w: number, h: number, ramp = clay): void {
  vessel(c, x + 1, y + 2, w - 2, h - 2, ramp);
  fillRect(c, x, y, w, 3, ramp.light);
  fillRect(c, x, y + 2, w, 1, ramp.dark);
  fillRect(c, x + 1, y, w - 2, 1, walnut.outline);
  setPixel(c, x, y + 1, ramp.highlight);
}

/** 32×28 over 2×1: trays of seedlings on a slatted table, a name on a stick in every one. */
function seedlings(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  const rng = rngFor('seedling table');
  for (const x of [3, 26]) upright(c, x, 18, 3, 9, PINE, rng);
  board(c, 5, 22, 22, 2, PINE, rng);
  for (let x = 1; x < 31; x += 6) board(c, x, 15, 6, 2, PINE, rng);
  board(c, 1, 17, 30, 2, PINE, rng);
  for (const [x, ramp] of [
    [2, oak],
    [17, walnut],
  ] as const) {
    fillRect(c, x, 12, 13, 2, walnut.outline);
    board(c, x, 13, 13, 3, ramp, rng);
  }
  // prettier-ignore
  stamp(c, 2, 5, ['.g....w......', 'glg..gw.g....', '.g..glw.lg.g.', '.s...sw.s.glg', '.s.g.sw.s..s.', '.sglgsw.s..s.', '.s.s.sw.s..s.'], {
    g: LIME.base, l: LIME.light, s: LIME.dark, w: linen.light,
  });
  // prettier-ignore
  stamp(c, 17, 4, ['...g......w..', '.g.l.g..g.w..', 'glgsglg.l.wg.', '.gsssg.glgwl.', '..gsg...s.ws.', '...s..g.s.ws.', '.g.s.glgs.ws.', '.s.s..s.s.ws.'], {
    g: green.light, l: green.highlight, s: green.base, w: linen.light,
  });
  dab(c, [[9, 5], [10, 5], [28, 4], [29, 4], [9, 6], [28, 5]], tomato.light); // prettier-ignore
  rimAround(c);
  return c;
}

/** 16×30 over 1×1: a good clay pot on a stand of its own, with a label. */
function yourPot(): PixelCanvas {
  const c = createPixelCanvas(16, 30);
  const rng = rngFor('your pot');
  for (const x of [3, 11]) upright(c, x, 23, 2, 6, oak, rng);
  board(c, 2, 21, 12, 3, oak, rng);
  clayPot(c, 3, 12, 10, 9);
  // prettier-ignore
  stamp(c, 5, 16, ['wwwwww', 'wrwwrw', 'wwrrww'], { w: linen.light, r: tomato.base });
  rimAround(c);
  return c;
}

/** Where the plant's earth is in the pot: its picture's foot, from the pot's top-left. */
export const POT_EARTH = 13;
/** 16×28: what grows in it, stage by stage (nothing to begin with). */
function potPlant(stage: number): PixelCanvas {
  const c = createPixelCanvas(16, 28);
  const foot = 27;
  if (stage === 0) return c;
  fillShape(c, (x, y) => insideEllipse(x, y, 7.5, foot, 3.4, 1.8), walnut.base);
  if (stage === 1) {
    dab(c, [[7, foot - 2], [8, foot - 3]], LIME.light); // prettier-ignore
    rimAround(c);
    return c;
  }
  const tall = [0, 0, 6, 13, 18][stage] ?? 18;
  for (let y = foot - tall; y < foot; y++) {
    setPixel(c, 7 + (y % 9 < 4 ? 0 : 1), y, green.base);
    setPixel(c, 8, y, green.dark);
  }
  leaf(c, { from: [7, foot - 3], to: [2, foot - 7], broad: 1.6 }, green);
  leaf(c, { from: [8, foot - 3], to: [13, foot - 7], broad: 1.6 }, green);
  if (stage >= 3) {
    leaf(c, { from: [7, foot - 8], to: [2, foot - 11], broad: 1.5 }, LIME);
    leaf(c, { from: [8, foot - 9], to: [13, foot - 13], broad: 1.5 }, LIME);
  }
  if (stage === 3) {
    fillShape(c, (x, y) => insideEllipse(x, y, 7.5, foot - 15, 2.4, 3), green.light);
    dab(c, [[7, foot - 18], [8, foot - 18], [7, foot - 17]], straw.light); // prettier-ignore
  }
  if (stage >= 4) {
    // A sunflower, as wide as a hat.
    const [cx, cy] = [7.5, foot - 20];
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      const tone = i % 2 === 0 ? straw.light : PALETTE.gold.light;
      for (const out of [4, 5, 6]) {
        setPixel(
          c,
          Math.round(cx + Math.cos(turn) * out),
          Math.round(cy + Math.sin(turn) * out),
          tone,
        );
      }
    }
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, 5, 5), PALETTE.gold.light);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, 3.2, 3.2), walnut.light);
    fillShape(c, (x, y) => insideEllipse(x, y, cx, cy, 1.8, 1.8), walnut.dark);
    dab(c, [[6, foot - 22], [8, foot - 21], [9, foot - 19]], oak.highlight); // prettier-ignore
  }
  rimAround(c);
  return c;
}

/** 32×30 on the wall over 2×1: two baskets of ferns on a rail. */
function ferns(): PixelCanvas {
  const c = createPixelCanvas(32, 30);
  board(c, 1, 1, 30, 2, walnut, rngFor('fern rail'));
  for (const [x, top, tones] of [
    [9, 8, green],
    [23, 11, LIME],
  ] as const) {
    for (let y = 3; y < top + 2; y++) for (const dx of [-3, 3]) setPixel(c, x + Math.round((dx * (y - 3)) / (top - 2)), y, straw.dark); // prettier-ignore
    // prettier-ignore
    stamp(c, x - 4, top + 2, ['oooooooo', 'obsbsbsd', 'osbsbsbd', '.bsbsbd.', '..dddd..'], { o: straw.light, b: straw.base, s: straw.dark, d: oak.dark });
    for (const [reach, lift, drop] of [[-8, 4, 10], [8, 4, 9], [-5, 6, 6], [5, 6, 5], [-7, 1, 14], [6, 1, 13]] as const) frond(c, [x, top + 1], reach, lift, drop, tones); // prettier-ignore
  }
  rimAround(c);
  return c;
}

/** 16×32 over 1×1: one plant with leaves like umbrellas. */
function bigLeaves(): PixelCanvas {
  const c = createPixelCanvas(16, 32);
  clayPot(c, 3, 22, 10, 9, glaze);
  for (const [x, y] of [[4, 12], [8, 7], [12, 14]] as const) for (let t = 0; t <= 10; t++) setPixel(c, Math.round(8 + ((x - 8) * t) / 10), Math.round(22 + ((y - 22) * t) / 10), green.dark); // prettier-ignore
  leaf(c, { from: [9, 15], to: [15, 20], broad: 3 }, SEA_GREEN);
  leaf(c, { from: [7, 15], to: [0, 19], broad: 3 }, green);
  leaf(c, { from: [9, 11], to: [15, 5], broad: 3 }, green);
  leaf(c, { from: [7, 11], to: [1, 4], broad: 3.2 }, SEA_GREEN);
  leaf(c, { from: [8, 10], to: [8, 1], broad: 2.8 }, green);
  rimAround(c);
  return c;
}

/** 48×30 over 3×1: a striped hammock between two posts, a cushion in it and a vine up one end. */
function hammock(): PixelCanvas {
  const c = createPixelCanvas(48, 30);
  const rng = rngFor('hammock');
  for (const x of [1, 44]) {
    upright(c, x, 2, 3, 27, oak, rng);
    fillRect(c, x - 1, 27, 5, 2, oak.dark);
  }
  const sag = (x: number): number => 9 + 9 * (1 - Math.pow((x - 23.5) / 19, 2));
  for (let x = 4; x < 44; x++) {
    const top = Math.round(sag(x));
    if (x < 9 || x > 38) {
      for (const d of [0, 2, 4]) setPixel(c, x, Math.round(8 + ((top - 8) * d) / 4), straw.base);
      continue;
    }
    const band = [tomato.light, linen.light, straw.light, linen.light, blue.light][Math.floor((x - 9) / 3) % 5] ?? linen.light; // prettier-ignore
    for (let y = top; y < top + 7; y++)
      setPixel(c, x, y, lit(band, y < top + 1 ? 1.12 : y > top + 4 ? 0.78 : 1));
    if (x % 3 === 0) setPixel(c, x, top + 7, linen.base);
  }
  // The dip somebody has just got out of: a leaf-green cushion, a book face down.
  // prettier-ignore
  stamp(c, 12, 10, ['.gggg..', 'hggggg.', 'hgggggd', 'hgggggd', '.ggggd.'], { g: green.light, h: green.highlight, d: green.base });
  // prettier-ignore
  stamp(c, 24, 15, ['...rr...', '.rrrrrr.', 'rrrwwrrr'], { r: PALETTE.teal.base, w: linen.highlight });
  // Up the right-hand post it goes, and along the rope.
  for (let y = 4; y < 26; y += 4) {
    leaf(
      c,
      { from: [45, y + 2], to: [y % 8 === 0 ? 41 : 47, y - 1], broad: 1.4 },
      y % 8 === 0 ? LIME : green,
    );
  }
  rimAround(c);
  return c;
}

/** 48×34 over 3×1: a palm, a cactus in a hat, trailing things, and the watering can they have hold of. */
function junglePots(): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  clayPot(c, 4, 23, 12, 10);
  for (const [dx, dy] of [[-9, -10], [9, -11], [-10, -2], [10, -3], [-4, -16], [5, -17]] as const) leaf(c, { from: [10, 20], to: [Math.max(0, 10 + dx), 20 + dy], broad: 2.2 }, dx < 0 ? green : LIME); // prettier-ignore
  fillRect(c, 9, 18, 2, 5, oak.base);
  // The cactus, with its red hat.
  clayPot(c, 22, 25, 9, 8, glaze);
  // prettier-ignore
  stamp(c, 21, 10, ['...lbbd....', '..lbwbbd...', 'l.lbbbbd.l.', 'lblbbwbdlb.', 'lbbbbbbdbb.', '.bbwbbbbbd.', '..lbbbbd...', '..lbbwbd...', '..lbwbbd...', '..lbbbbd...', '..lbbbwd...', '..lbbbbd...', '..lwbbbd...', '..lbbbbd...', '..lbbbbd...'], {
    l: SEA_GREEN.highlight, b: SEA_GREEN.light, d: SEA_GREEN.base, w: linen.highlight,
  });
  // prettier-ignore
  stamp(c, 22, 6, ['...rr...', '..rrrr..', '..wwww..', 'rrrrrrrr'], { r: tomato.base, w: linen.light });
  // The can, and the vine that has taken a liking to it.
  // prettier-ignore
  stamp(c, 34, 21, ['...kkkk....', '..k....k...', 'r.k....k...', 'rr.bbbbbb..', '.rrbhbbbbk.', '..rbhbbbb.k', '...bhbbbb.k', '...bhbbbbk.', '...bbbbbb..', '...dddddd..', '...dddddd..'], {
    k: blue.dark, b: blue.light, h: blue.highlight, d: blue.base, r: blue.light,
  });
  for (const [x, y, side] of [
    [32, 30, 1],
    [36, 28, -1],
    [39, 25, 1],
    [42, 22, -1],
    [44, 19, 1],
  ] as const) {
    setPixel(c, x, y, green.dark);
    leaf(c, { from: [x, y], to: [x + side * 3, y - 3], broad: 1.3 }, LIME);
  }
  rimAround(c);
  return c;
}

/** 16×80 on the floor: the chalk line down the middle, rubbed here and there, and leaves over it. */
function line(): PixelCanvas {
  const c = createPixelCanvas(16, 80);
  const rng = rngFor('chalk line');
  for (let y = 0; y < 76; y++) {
    if (rng.chance(0.1)) continue;
    setPixel(c, 7, y, rng.chance(0.75) ? linen.light : linen.dark);
    if (rng.chance(0.55)) setPixel(c, 8, y, linen.base);
  }
  // A runner from the pumpkin: over the line, and no sign of stopping.
  const at = (x: number): number => Math.round(48 + Math.sin(x / 2.6) * 2);
  for (let x = 2; x < 16; x++) setPixel(c, x, at(x), green.base);
  leaf(c, { from: [12, 48], to: [14, 42], broad: 2 }, green);
  leaf(c, { from: [9, 50], to: [7, 56], broad: 2 }, LIME);
  leaf(c, { from: [5, 48], to: [1, 43], broad: 1.8 }, green);
  dab(c, [[2, 47], [1, 46], [1, 48], [3, 46]], PALETTE.gold.light); // prettier-ignore
  return c;
}

/** 48×30 over 3×1: one table, two opinions. Left: a cloth and one cup, dead straight. Right: a forest. */
function halvesTable(): PixelCanvas {
  const c = createPixelCanvas(48, 30);
  const rng = rngFor('halves table');
  for (const x of [4, 41]) upright(c, x, 20, 3, 9, oak, rng);
  for (let i = 0; i < 3; i++) board(c, 1, 10 + i * 3, 46, 3, oak, rng);
  fillRect(c, 1, 19, 46, 2, oak.dark);
  // Nell's cloth: pressed, blue-edged, hanging exactly as far as it should.
  for (let y = 10; y < 23; y++) fillRect(c, 2, y, 21, 1, y >= 19 ? linen.base : linen.light);
  fillRect(c, 2, 22, 21, 1, blue.light);
  fillRect(c, 3, 11, 19, 1, blue.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 10.5, 15.5, 4.5, 2), linen.highlight);
  vessel(c, 8, 11, 5, 4, blue);
  fillRect(c, 9, 11, 3, 1, walnut.base);
  setPixel(c, 13, 12, blue.dark);
  fillRect(c, 17, 13, 1, 5, hexToRgba('#a8b0bc'));
  fillRect(c, 19, 13, 1, 5, hexToRgba('#a8b0bc'));
  // Poppy's: a fern, a trowel, a tray, and a cup of tea in there somewhere.
  clayPot(c, 31, 9, 8, 7);
  for (const [reach, lift, drop] of [[-9, 5, 6], [9, 5, 6], [-6, 7, 1], [6, 7, 1], [-10, 2, 10], [7, 2, 9]] as const) frond(c, [35, 9], reach, lift, drop, green); // prettier-ignore
  vessel(c, 42, 13, 4, 4, tomato);
  // prettier-ignore
  stamp(c, 25, 15, ['kk...', '.kkii', '..iii'], { k: tomato.dark, i: hexToRgba('#a8b0bc') });
  dab(c, [[28, 18], [30, 19], [38, 18], [40, 17]], walnut.base); // prettier-ignore
  rimAround(c);
  return c;
}

export function paintJungleSprites(): SpriteSource[] {
  return [
    { key: 'seedling_table', frames: [seedlings()] },
    { key: 'your_pot', frames: [yourPot()] },
    { key: POT_PLANT_KEY, frames: Array.from({ length: POT_STAGES }, (_, i) => potPlant(i)) },
    { key: 'hanging_ferns', frames: [ferns()] },
    { key: 'big_leaves', frames: [bigLeaves()] },
    { key: 'hammock', frames: [hammock()] },
    { key: 'jungle_pots', frames: [junglePots()] },
    { key: 'house_line', frames: [line()] },
    { key: 'halves_table', frames: [halvesTable()] },
  ];
}
