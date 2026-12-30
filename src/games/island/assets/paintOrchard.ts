// Old Tom's orchard: the apple trees (a short sturdy trunk under a broad, low crown), the straw
// beehives on their bench, a bee, the basket that stands by a tree at picking time, and the apple you
// pick. The trees are painted as in summer, their apples small and green; `seasonTurns` turns them by
// exact colours: white blossom in spring, red apples in autumn, snowed over in winter.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { leafClusters, paintLeafCrown } from './foliage';
import { PALETTE } from './palette';

export const APPLE_TREE_KEY = 'tree_apple';
export const ORCHARD_KEYS = {
  bee: 'orchard_bee',
  basket: 'orchard_basket',
  apple: 'orchard_apple',
} as const;
export const BEE_FRAME_COUNT = 2;
export const APPLE_FRAME_COUNT = 3;

/** The apples' painted (summer) colours. */
export const TREE_APPLES = { skin: '#a6cc4e', light: '#dcf094', shade: '#5a8a30' } as const;

const TREE = { width: 34, height: 36 } as const;
const VARIANTS = 3;
/** Where apples hang (their top-left), spread over the crown; each tree leaves out a few. */
const APPLES: readonly (readonly [x: number, y: number])[] = [
  [6, 9],
  [13, 5],
  [21, 6],
  [27, 11],
  [10, 14],
  [18, 12],
  [24, 17],
  [5, 18],
  [15, 20],
  [29, 19],
];

function appleTree(key: string): PixelCanvas {
  const rng = createRng(hashString(key));
  const canvas = createPixelCanvas(TREE.width, TREE.height);
  const { outline, dark, base, light } = PALETTE.bark;
  const bottom = TREE.height - 1;
  // A short, thick trunk, flaring at the roots.
  fillRect(canvas, 13, 22, 8, bottom - 21, outline);
  fillRect(canvas, 14, 22, 6, bottom - 22, base);
  fillRect(canvas, 14, 22, 2, bottom - 22, light);
  fillRect(canvas, 18, 22, 2, bottom - 22, dark);
  setPixel(canvas, 16, 29, dark);
  setPixel(canvas, 17, 30, dark);
  for (const [x, width] of [
    [11, 2],
    [21, 2],
  ] as const) {
    fillRect(canvas, x, bottom, width, 1, outline);
  }
  // Two low boughs, just showing under the leaves.
  for (let i = 0; i < 5; i++) {
    fillRect(canvas, 11 - i, 26 - i, 4, 1, outline);
    fillRect(canvas, 19 + i, 26 - i, 4, 1, outline);
  }
  const crown = { cx: 17, cy: 13, rx: 16.5, ry: 12.5 };
  paintLeafCrown(
    canvas,
    leafClusters(crown, { clusterRadius: 4, spacing: 5, rimClusters: 14 }, rng),
    crown,
    PALETTE.leafy,
  );
  for (const [ax, ay] of APPLES) {
    if (rng.chance(0.2)) continue;
    const x = ax + rng.int(-1, 1);
    const y = ay + rng.int(-1, 1);
    fillRect(canvas, x, y, 2, 2, hexToRgba(TREE_APPLES.skin));
    setPixel(canvas, x, y, hexToRgba(TREE_APPLES.light));
    fillRect(canvas, x, y + 2, 2, 1, hexToRgba(TREE_APPLES.shade));
  }
  return canvas;
}

/** Half the skep's width, row by row from its top. */
const SKEP_HALF = [1, 3, 4, 5, 5, 6, 6, 6, 7, 7, 7, 7, 7] as const;
const STRAW = {
  outline: hexToRgba('#7a4c18'),
  shade: hexToRgba('#b87c28'),
  base: hexToRgba('#e0ac48'),
  light: hexToRgba('#f4cf74'),
  shine: hexToRgba('#fdeaa8'),
  hole: hexToRgba('#3a2210'),
} as const;
const HIVE = { width: 16, height: 19 } as const;

/** A straw skep: coils of straw wound into a dome, a little doorway, on a wooden bench. */
function beehive(): PixelCanvas {
  const c = createPixelCanvas(HIVE.width, HIVE.height);
  const middle = HIVE.width / 2;
  SKEP_HALF.forEach((half, y) => {
    for (let x = middle - half; x < middle + half; x++) {
      const across = (x - (middle - half)) / (2 * half);
      const edge = x === middle - half || x === middle + half - 1 || y === 0;
      // (Each coil is three rows: lit, plain, and the shaded join under it.)
      const row = y % 3;
      const colour = edge
        ? STRAW.outline
        : row === 0
          ? STRAW.shade
          : across > 0.75
            ? STRAW.shade
            : row === 1 && across < 0.45
              ? STRAW.shine
              : across < 0.5
                ? STRAW.light
                : STRAW.base;
      setPixel(c, x, y, colour);
    }
  });
  fillRect(c, middle - 2, 10, 4, 3, STRAW.hole);
  for (const x of [middle - 2, middle + 1]) setPixel(c, x, 10, STRAW.outline);
  const { outline, base, light, dark } = PALETTE.dock;
  fillRect(c, 0, 13, HIVE.width, 3, outline);
  fillRect(c, 1, 13, HIVE.width - 2, 1, light);
  fillRect(c, 1, 14, HIVE.width - 2, 1, base);
  for (const x of [1, HIVE.width - 4]) {
    fillRect(c, x, 16, 3, 3, outline);
    fillRect(c, x + 1, 16, 1, 2, dark);
  }
  return c;
}

const INK: Readonly<Record<string, Rgba>> = {
  // A bee: gold and dark, wings a pale blur.
  y: hexToRgba('#ffcf3a'),
  k: hexToRgba('#3a2410'),
  w: hexToRgba('#f4fbff'),
  // Apples, stalk and leaf.
  r: hexToRgba('#dc3428'),
  l: hexToRgba('#ff9c80'),
  d: hexToRgba('#8c1a20'),
  s: hexToRgba('#5a3a1a'),
  g: hexToRgba('#6ea83c'),
  // Wicker.
  o: hexToRgba('#6a4218'),
  b: hexToRgba('#c08a44'),
  h: hexToRgba('#e4b870'),
};

function fromRows(rows: readonly string[]): PixelCanvas {
  const c = createPixelCanvas(rows[0]?.length ?? 1, rows.length);
  rows.forEach((row, y) =>
    [...row].forEach((ink, x) => {
      const colour = INK[ink];
      if (colour) setPixel(c, x, y, colour);
    }),
  );
  return c;
}

const BEE: readonly (readonly string[])[] = [
  ['.ww..', 'kykyk', '.....'],
  ['.....', 'kykyk', '.ww..'],
];
const BASKET = [
  '...rl.rl...',
  '.rlrrgrrrl.',
  '.rrdrrrddr.',
  'ohhhhhhhhho',
  'obhbhbhbhbo',
  '.ohbhbhbho.',
  '.obhbhbhbo.',
  '..ooooooo..',
];
const APPLE = ['..sg.', '.rrr.', 'rlrrd', 'rrrrd', '.rdd.'];
/** Bites taken out of it, from the right (pixels). */
const BITTEN_PX = [0, 2, 3] as const;

const apple = (bites: number): PixelCanvas =>
  fromRows(APPLE.map((row) => row.slice(0, row.length - bites).padEnd(row.length, '.')));

export function paintOrchardSprites(): SpriteSource[] {
  return [
    ...Array.from({ length: VARIANTS }, (_, i) => {
      const key = `${APPLE_TREE_KEY}.${String(i)}`;
      return { key, frames: [appleTree(key)] };
    }),
    { key: 'beehive', frames: [beehive()] },
    { key: ORCHARD_KEYS.bee, frames: BEE.map(fromRows) },
    { key: ORCHARD_KEYS.basket, frames: [fromRows(BASKET)] },
    { key: ORCHARD_KEYS.apple, frames: BITTEN_PX.map(apple) },
  ];
}
