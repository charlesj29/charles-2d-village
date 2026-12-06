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
import { fillEllipse } from './paint';
import { PALETTE } from './palette';

export const KITCHEN_KEYS = {
  stove: 'kitchen_stove',
  shelf: 'wall_shelf',
  rug: 'rug_round',
  sunbeam: 'glow_sunbeam',
} as const;

const O = PALETTE.wall.outline;
const IRON = {
  dark: hexToRgba('#2c2a30'),
  base: hexToRgba('#4a4852'),
  light: hexToRgba('#6e6c78'),
};
const COPPER = {
  dark: hexToRgba('#8a4a24'),
  base: hexToRgba('#c8743a'),
  light: hexToRgba('#f0a868'),
};
const CUP = {
  blue: hexToRgba('#6c9ad0'),
  cream: hexToRgba('#f4ecd8'),
  green: hexToRgba('#7cb070'),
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
  k: IRON.light,
};

/** 32×24 over 2×1: the counter (cupboard doors, a board with a loaf) and the stove with its kettle. */
function stove(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const wood = PALETTE.dock;
  // The counter, on the left.
  fillRect(c, 0, 8, 17, 16, O);
  fillRect(c, 1, 9, 15, 2, wood.light); // worktop
  fillRect(c, 1, 11, 15, 12, wood.base);
  fillRect(c, 8, 11, 1, 12, O); // between the doors
  for (const x of [6, 10]) fillRect(c, x, 15, 1, 3, wood.dark); // handles
  fillRect(c, 1, 22, 15, 1, wood.dark);
  // A cutting board and a loaf on the worktop.
  fillRect(c, 3, 6, 9, 3, O);
  fillRect(c, 4, 7, 7, 1, PALETTE.bark.light);
  fillEllipse(c, 7, 5, 3, 2, PALETTE.thatch.base);
  setPixel(c, 6, 4, PALETTE.thatch.highlight);
  // The stove, on the right: iron, an oven door with a warm window, a pipe up the wall.
  fillRect(c, 17, 8, 15, 16, O);
  fillRect(c, 18, 9, 13, 2, IRON.light); // the hob
  fillRect(c, 18, 11, 13, 12, IRON.base);
  fillRect(c, 20, 13, 9, 7, IRON.dark); // the oven door
  fillRect(c, 22, 15, 5, 2, PALETTE.fire.mid);
  setPixel(c, 23, 15, PALETTE.fire.bright);
  fillRect(c, 18, 22, 13, 1, IRON.dark);
  fillRect(c, 28, 0, 3, 8, O); // the pipe
  setPixel(c, 29, 1, IRON.light);
  fillRect(c, 29, 2, 1, 6, IRON.base);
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
  const wood = PALETTE.dock;
  // The board on two brackets.
  fillRect(c, 0, 12, 32, 3, O);
  fillRect(c, 1, 13, 30, 1, wood.light);
  for (const x of [4, 26]) fillRect(c, x, 15, 2, 3, O);
  // Cups and jars standing on it.
  const things: readonly (readonly [x: number, w: number, h: number, colour: typeof CUP.blue])[] = [
    [2, 4, 4, CUP.blue],
    [7, 4, 4, CUP.cream],
    [12, 5, 8, PALETTE.cabin.glass],
    [18, 5, 7, PALETTE.terracotta.light],
    [24, 4, 4, CUP.green],
  ];
  for (const [x, w, h, colour] of things) {
    fillRect(c, x, 12 - h, w, h, O);
    fillRect(c, x + 1, 13 - h, w - 2, h - 1, colour);
  }
  // The jars' lids and a cup's handle.
  fillRect(c, 12, 3, 5, 1, PALETTE.bark.base);
  fillRect(c, 18, 4, 5, 1, PALETTE.bark.base);
  setPixel(c, 6, 9, O);
  return c;
}

/** 48×32 flat over 3×2: a round braided rug in warm rings. */
function roundRug(): PixelCanvas {
  const c = createPixelCanvas(48, 32);
  const rings = [
    hexToRgba('#6a4a2e'),
    hexToRgba('#c8a064'),
    hexToRgba('#8a9a5c'),
    hexToRgba('#e0c890'),
    hexToRgba('#b06a4a'),
    hexToRgba('#e8d8b0'),
  ];
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 48; x++) {
      const d = Math.hypot((x + 0.5 - 24) / 23, (y + 0.5 - 16) / 15);
      if (d >= 1) continue;
      const ring = Math.min(rings.length - 1, Math.floor((1 - d) * rings.length * 1.2));
      const colour = rings[ring];
      // A braided look: a darker stitch now and then along each ring.
      const stitch = ring > 0 && (x * 3 + y * 5) % 11 === 0;
      if (colour) setPixel(c, x, y, stitch ? (rings[0] ?? colour) : colour);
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
