// Ducks on the lake, seen from the side (facing left; mirrored for right):
// a white mother and small yellow ducklings, built from round shapes and
// lit and outlined
// like the rabbits. Only what floats above the water
// is drawn; a broken line of light ripples along the waterline. The mother
// has two swimming frames (the ripple moves) and two dabbling frames (head
// under, tail up, wiggling); ducklings have the two swimming frames.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

/** Frame indexes in the mother's strip; ducklings only have `swim`. */
export const DUCK_FRAMES = { swim: [0, 1], dabble: [2, 3], sleep: 4 } as const;
export const DUCK_FRAME_COUNT = 5;
export const DUCKLING_FRAMES = { swim: [0, 1], sleep: 2 } as const;
export const DUCKLING_FRAME_COUNT = 3;
export const DUCK_KEYS = { mother: 'duck_mother', duckling: 'duck_duckling' } as const;

/** Sprite sizes, and the row of the waterline (the ripple row) in each. */
export const DUCK_SPRITE = { width: 16, height: 12, waterline: 9 } as const;
export const DUCKLING_SPRITE = { width: 12, height: 10, waterline: 7 } as const;

const mother = (): SoftGrid => softGrid(DUCK_SPRITE.width, DUCK_SPRITE.height);
const baby = (): SoftGrid => softGrid(DUCKLING_SPRITE.width, DUCKLING_SPRITE.height);

/** Clears everything under the water, outlines what's above, and ripples the waterline. */
function floatOnWater(g: SoftGrid, waterline: number, phase: number): void {
  for (let y = waterline; y < g.height; y++) g.cells[y]?.fill('.');
  outline(g);
  g.cells[waterline]?.fill('.');
  // The ripple runs along under the body, a little wider, in broken dashes.
  const above = g.cells[waterline - 1] ?? [];
  const left = above.findIndex((l) => l !== '.');
  const right = above.length - 1 - [...above].reverse().findIndex((l) => l !== '.');
  if (left < 0) return;
  for (let x = left - 2; x <= right + 2; x++) {
    if ((x + phase) % 4 !== 3) put(g, x, waterline, 'r');
  }
  // A couple of short wavelets beside it, on the row below.
  for (const x of [left - 3 + phase, right + 2 - phase]) put(g, x, waterline + 1, 'r');
}

/** The folded wing: two rows of feathers, their tips lifting towards the tail. */
function wing(g: SoftGrid, x: number, y: number): void {
  ellipse(g, x, y, 3.4, 1.9, 's');
  ellipse(g, x - 0.4, y - 0.5, 3, 1.5, 'w');
  put(g, x + 0.2, y, 's');
  put(g, x + 2, y - 0.4, 's');
  put(g, x + 3.6, y - 0.9, 's');
}

function motherSwimming(phase: number): SoftGrid {
  const g = mother();
  // The tail: a short wedge of feathers, lifted.
  capsule(g, 12, 6.4, 13.4, 5, 1.2, 'w');
  put(g, 14, 4, 'w');
  ellipse(g, 8.8, 9, 5.5, 4.6, 'w', 's'); // a big round body
  ellipse(g, 5.4, 8, 2.9, 2.8, 'w'); // the breast
  wing(g, 9.6, 6.8);
  capsule(g, 5.4, 7, 5.4, 4, 1.9, 'w'); // a short, soft neck
  put(g, 7, 5, 's'); // its shade where it meets the back
  ellipse(g, 5.4, 3.1, 2.8, 2.3, 'w'); // head
  put(g, 2, 3, 'b'); // a flat bill
  put(g, 1, 4, 'b');
  put(g, 2, 4, 'B');
  put(g, 4, 3, 'e');
  put(g, 5, 4, 'c'); // a rosy cheek
  floatOnWater(g, DUCK_SPRITE.waterline, phase);
  return g;
}

function motherDabbling(wiggle: number): SoftGrid {
  const g = mother();
  ellipse(g, 8, 8.4, 5.2, 3.4, 'w', 's'); // the rear half, tipped up
  ellipse(g, 9 + wiggle * 0.5, 5.8, 3.3, 3, 'w', 's'); // the round rump
  capsule(g, 9.6, 4, 10.4 + wiggle, 2, 0.8, 'w'); // the tail, wiggling
  capsule(g, 5.4, 7.6, 7.6, 6, 0.6, 's'); // wing edges
  put(g, 6.6, 8, 's');
  floatOnWater(g, DUCK_SPRITE.waterline, wiggle > 0 ? 2 : 0);
  return g;
}

/** Asleep: head turned back and tucked onto the back, eyes closed. */
function motherSleeping(): SoftGrid {
  const g = mother();
  capsule(g, 12.2, 7, 13.6, 5.4, 0.9, 'w'); // tail, settled
  ellipse(g, 8.4, 8.2, 5.8, 3.9, 'w', 's'); // body, low and round
  wing(g, 9.6, 7.4);
  ellipse(g, 7, 5.6, 3, 2.4, 's'); // the head's shade on the back
  ellipse(g, 6.8, 4.9, 2.9, 2.4, 'w'); // head, resting on the back
  capsule(g, 8.6, 5.4, 9.4, 5.8, 0.5, 'b'); // bill tucked into the feathers
  put(g, 6, 5, 'z'); // a closed eye
  put(g, 7, 5, 'z');
  floatOnWater(g, DUCK_SPRITE.waterline, 1);
  return g;
}

function ducklingSleeping(): SoftGrid {
  const g = baby();
  ellipse(g, 6.2, 6.4, 4.2, 3, 'w', 's'); // body
  ellipse(g, 5, 4.2, 2.4, 2.1, 'w'); // head, nestled down
  put(g, 6.8, 4.6, 'b'); // bill tucked in
  put(g, 5, 4.4, 'z'); // a closed eye
  floatOnWater(g, DUCKLING_SPRITE.waterline, 1);
  return g;
}

function duckling(phase: number): SoftGrid {
  const g = baby();
  put(g, 10, 4.6, 'w'); // a tiny tail
  ellipse(g, 6.4, 6.6, 4, 3.4, 'w', 's'); // body
  capsule(g, 7, 5.6, 8.4, 5.2, 0.5, 's'); // wing nub
  ellipse(g, 4.2, 3.4, 2.6, 2.4, 'w'); // head (big, for a baby)
  put(g, 1, 4, 'b'); // bill
  put(g, 3.4, 2.8, 'e');
  put(g, 4.4, 4, 'c');
  floatOnWater(g, DUCKLING_SPRITE.waterline, phase);
  return g;
}

/** Light glinting on teal lake water. */
const RIPPLE = hexToRgba('#a6e2e4');

const MOTHER: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#f8f5f0'),
  s: hexToRgba('#cfcbd8'),
  b: hexToRgba('#f8a83a'),
  B: hexToRgba('#d97a24'),
  e: hexToRgba('#262028'),
  c: hexToRgba('#f8cfc6'),
  r: RIPPLE,
};

const DUCKLING: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#ffd95a'),
  s: hexToRgba('#e2ae36'),
  b: hexToRgba('#f08a24'),
  e: hexToRgba('#2a1f14'),
  c: hexToRgba('#f8a860'),
  r: RIPPLE,
};
/** Painted as they are: the bill, the eye and the water. */
const DETAILS = 'bBer';
const toCanvas = (g: SoftGrid, colours: Readonly<Record<string, Rgba>>): PixelCanvas =>
  paintCreature(g, colours, DETAILS);

export function paintDuckSprites(): SpriteSource[] {
  return [
    {
      key: DUCK_KEYS.mother,
      frames: [
        motherSwimming(0),
        motherSwimming(2),
        motherDabbling(0),
        motherDabbling(1),
        motherSleeping(),
      ].map((g) => toCanvas(g, MOTHER)),
    },
    {
      key: DUCK_KEYS.duckling,
      frames: [duckling(0), duckling(2), ducklingSleeping()].map((g) => toCanvas(g, DUCKLING)),
    },
  ];
}
