// The cottage's cozy corner: a kitchen counter with a little iron stove and a copper kettle, a
// wall shelf of cups and jars above it, a round braided rug, and a soft beam of sunlight that
// falls through each window by day (drawn blended, faded as a whole).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { dab, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround } from './timber';

export const KITCHEN_KEYS = {
  stove: 'kitchen_stove',
  shelf: 'wall_shelf',
  rug: 'rug_round',
  sunbeam: 'glow_sunbeam',
} as const;

const O = ROOM.walnut.outline;
const COPPER = {
  dark: hexToRgba('#8a4a24'),
  base: hexToRgba('#c8743a'),
  light: hexToRgba('#f0a868'),
};

/**
 * A round copper kettle: a lid with a knob under an arched handle, a shine on its shoulder and a
 * spout rising on the right, sitting on the hob (its bottom row is the hob's top edge).
 */
// prettier-ignore
const KETTLE = [
  '...oooooo...',
  '..o......o..',
  '..o..oo..o.o',
  '..ooodkooo.o',
  '.oLLccccdoco',
  'oLLcccccccdo',
  'oLcccccccdo.',
  '.ooooooooo..',
];
const KETTLE_X = 17;
const KETTLE_COLOURS: Readonly<Record<string, typeof O>> = {
  o: O,
  L: COPPER.light,
  c: COPPER.base,
  d: COPPER.dark,
  k: ROOM.iron.light,
};

/** 32×24 over 2×1: the counter (cupboard doors, a board with a loaf) and the stove with its kettle. */
function stove(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const oak = ROOM.oak;
  const rng = rngFor('counter');
  // The counter, on the left: a thick top over two panelled doors.
  fillRect(c, 1, 11, 16, 12, oak.base);
  for (const x of [2, 9]) {
    fillRect(c, x, 12, 7, 10, oak.light);
    fillRect(c, x + 1, 13, 5, 8, oak.base);
    fillRect(c, x + 1, 13, 5, 1, oak.dark);
    fillRect(c, x + 1, 13, 1, 8, oak.dark);
  }
  fillRect(c, 1, 22, 16, 1, oak.outline);
  for (const x of [7, 10]) {
    fillRect(c, x, 15, 1, 2, PALETTE.gold.light);
    setPixel(c, x, 17, PALETTE.gold.dark);
  }
  board(c, 1, 8, 16, 3, oak, rng);
  fillRect(c, 1, 11, 16, 1, oak.outline);
  // A checked cloth hanging from its edge.
  for (let y = 9; y < 15; y++) {
    for (let x = 12; x < 16; x++) {
      const check = (x + Math.floor(y / 2)) % 2 === 0;
      setPixel(c, x, y, check ? ROOM.linen.light : ROOM.glaze.light);
    }
  }
  fillRect(c, 12, 15, 4, 1, ROOM.linen.dark);
  // A cutting board and a crusty loaf on the worktop.
  fillRect(c, 2, 7, 10, 1, ROOM.walnut.light);
  stamp(c, 3, 3, ['.lllllll.', 'lbsbsbsbd', 'bbbsbsbbd', '.ddddddd.'], {
    l: hexToRgba('#e6b46a'),
    b: hexToRgba('#c98a42'),
    s: hexToRgba('#f4d9a0'),
    d: hexToRgba('#94602c'),
  });
  // The stove, on the right: iron, an oven door with a warm window, a pipe up the wall.
  const iron = ROOM.iron;
  fillRect(c, 29, 0, 2, 8, iron.base); // the pipe
  fillRect(c, 29, 0, 1, 8, iron.light);
  fillRect(c, 29, 3, 2, 1, iron.dark);
  fillRect(c, 18, 9, 13, 14, iron.base);
  fillRect(c, 18, 8, 13, 2, iron.light); // the hob
  fillRect(c, 18, 8, 13, 1, iron.highlight);
  fillRect(c, 18, 10, 1, 12, iron.light);
  fillRect(c, 30, 10, 1, 12, iron.dark);
  fillRect(c, 20, 12, 9, 8, iron.dark); // the oven door
  fillRect(c, 21, 12, 7, 1, iron.highlight); // its rail
  fillRect(c, 22, 15, 5, 3, PALETTE.fire.deep);
  fillRect(c, 22, 15, 5, 2, PALETTE.fire.mid);
  setPixel(c, 23, 15, PALETTE.fire.bright);
  setPixel(c, 24, 15, PALETTE.fire.bright);
  fillRect(c, 18, 21, 13, 1, iron.dark);
  for (const x of [19, 28]) fillRect(c, x, 22, 2, 1, iron.outline);
  rimAround(c);
  // The kettle on the hob (clear of the pipe).
  KETTLE.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const colour = KETTLE_COLOURS[letter];
      if (colour) setPixel(c, KETTLE_X + x, y, colour);
    });
  });
  return c;
}

/** 32×24 over the 2×1 wall tiles (its lower part left clear for the counter in front): a shelf. */
function shelf(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  board(c, 1, 12, 30, 2, ROOM.oak, rngFor('shelf'));
  for (const x of [4, 26]) {
    fillRect(c, x, 14, 2, 2, ROOM.oak.dark);
    setPixel(c, x, 16, ROOM.oak.dark);
  }
  // A blue mug, a cream bowl, a jar of jam, a jar of flour and a potted herb.
  vessel(c, 2, 8, 4, 4, ROOM.glaze);
  setPixel(c, 6, 9, ROOM.glaze.dark);
  setPixel(c, 6, 10, ROOM.glaze.dark);
  fillRect(c, 8, 9, 5, 1, ROOM.linen.highlight);
  fillRect(c, 8, 10, 5, 1, ROOM.linen.base);
  fillRect(c, 9, 11, 3, 1, ROOM.linen.dark);
  vessel(c, 14, 5, 5, 7, ROOM.clay);
  fillRect(c, 14, 4, 5, 2, ROOM.linen.light); // its cloth lid
  setPixel(c, 16, 5, hexToRgba('#c04a4a'));
  fillRect(c, 15, 8, 3, 2, ROOM.linen.light); // and label
  vessel(c, 20, 6, 4, 6, ROOM.linen);
  fillRect(c, 20, 5, 4, 1, ROOM.oak.base);
  vessel(c, 26, 9, 4, 3, ROOM.clay);
  dab(c, [[25, 7], [27, 5], [29, 6], [28, 7], [30, 8], [26, 8]], ROOM.leaf.light); // prettier-ignore
  dab(c, [[26, 6], [26, 7], [27, 6], [27, 7], [28, 6], [27, 8], [28, 8], [29, 7], [29, 8]], ROOM.leaf.base); // prettier-ignore
  rimAround(c);
  return c;
}

/** 48×32 flat over 3×2: a round rug of braided wool, ring in ring. */
function roundRug(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const rings = ['#7a5636', '#cda86c', '#7f9460', '#e6d2a0', '#b5694c', '#ecdcb6', '#7f9460'].map((hex) => hexToRgba(hex)); // prettier-ignore
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = (x + 0.5 - 24) / 23;
      const dy = (y + 0.5 - 16) / 15;
      const d = Math.hypot(dx, dy);
      if (d >= 1) continue;
      const ring = Math.min(rings.length - 1, Math.floor((1 - d) * rings.length));
      const colour = rings[ring];
      if (!colour) continue;
      // The braid: a shade that leans the other way in every other ring.
      const round = (Math.atan2(dy, dx) / Math.PI) * (rings.length - ring) * 5;
      const inRing = (1 - d) * rings.length - ring;
      const twist = Math.floor(round + (ring % 2 ? inRing : -inRing) * 1.4);
      setPixel(c, x, y, lit(colour, twist % 2 === 0 ? 1 : 0.88));
    }
  }
  return c;
}

/**
 * 24×40: a slanting beam of sunlight on the floor, as from a window high in the back wall (it
 * leans right as it falls), brightest near the wall, dithered away at its edges and its end.
 */
function sunbeam(): PixelCanvas {
  const c = createPixelCanvas(24, 40);
  const width = 12;
  for (let y = 0; y < 40; y++) {
    const left = Math.round(y * 0.3);
    const fade = 1 - y / 40;
    for (let x = left; x < left + width && x < 24; x++) {
      const edge = x === left || x === left + width - 1 || y > 32;
      if (edge && (x + y) % 2 === 1) continue;
      setPixel(c, x, y, hexToRgba('#fff2c8', Math.round(40 + 60 * fade)));
    }
  }
  return c;
}

export function paintKitchenSprites(): SpriteSource[] {
  return [
    { key: KITCHEN_KEYS.stove, frames: [stove()] },
    { key: KITCHEN_KEYS.shelf, frames: [shelf()] },
    { key: KITCHEN_KEYS.rug, frames: [roundRug()] },
    { key: KITCHEN_KEYS.sunbeam, frames: [sunbeam()] },
  ];
}
