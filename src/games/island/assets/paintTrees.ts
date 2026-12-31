// The trees and bushes, each kind in a few clearly different shapes. Big trees are 32×32 and the
// giant forest trees 48×48 (crowns over their 2-tile trunk footprint), small trees 16×32, bushes
// 16×16; all stand on the bottom row. How leaves, needles and bark are painted: `leafage.ts`.
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import {
  paintBarkTrunk,
  paintLeafage,
  paintPine,
  shadeUnderCrown,
  type Bough,
  type Tier,
  type TrunkShape,
} from './leafage';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';

/** Round, tall and wide: no two oaks alike. */
const OAKS: readonly { readonly boughs: readonly Bough[]; readonly trunk: TrunkShape }[] = [
  {
    boughs: [
      { x: 16, y: 9.6, rx: 11.2, ry: 9 },
      { x: 8, y: 13.6, rx: 8.7, ry: 8.2 },
      { x: 24, y: 14.1, rx: 8.7, ry: 8.2 },
      { x: 15.5, y: 17.1, rx: 10.1, ry: 8.4 },
    ],
    trunk: { left: 13, width: 6, top: 21, bottom: 31 },
  },
  {
    boughs: [
      { x: 17, y: 8.1, rx: 9, ry: 7.4 },
      { x: 9.5, y: 12.6, rx: 7.8, ry: 7.2 },
      { x: 23, y: 15.1, rx: 9, ry: 7.8 },
      { x: 12, y: 18.6, rx: 9.5, ry: 6.7 },
    ],
    trunk: { left: 13, width: 5, top: 21, bottom: 31 },
  },
  {
    boughs: [
      { x: 12, y: 9.6, rx: 9.5, ry: 8.4 },
      { x: 22, y: 10.6, rx: 9.5, ry: 8.4 },
      { x: 7, y: 16.1, rx: 7.6, ry: 7 },
      { x: 25.5, y: 17.1, rx: 7.2, ry: 6.5 },
      { x: 16, y: 17.1, rx: 8.5, ry: 7.7 },
    ],
    trunk: { left: 13, width: 6, top: 21, bottom: 31 },
  },
];

/** Limbs reaching up into the leaves from the top of the trunk. */
function limbs(canvas: PixelCanvas, trunk: TrunkShape, reach: number): void {
  const { outline, base, dark } = PALETTE.bark;
  for (let i = 0; i < reach; i++) {
    const y = trunk.top + 3 - i;
    fillRect(canvas, trunk.left - 1 - i, y, 3, 1, outline);
    setPixel(canvas, trunk.left - i, y, base);
    fillRect(canvas, trunk.left + trunk.width - 2 + i, y, 3, 1, outline);
    setPixel(canvas, trunk.left + trunk.width - 1 + i, y, dark);
  }
}

function broadleafTree(
  size: number,
  { boughs, trunk }: { readonly boughs: readonly Bough[]; readonly trunk: TrunkShape },
  rng: Rng,
  leafSize = 1,
): PixelCanvas {
  const canvas = createPixelCanvas(size, size);
  paintBarkTrunk(canvas, trunk, PALETTE.bark, rng);
  limbs(canvas, trunk, 6);
  paintLeafage(canvas, boughs, PALETTE.oak, rng, leafSize);
  shadeUnderCrown(canvas, PALETTE.bark, 3);
  return canvas;
}

function bigOak(rng: Rng, variant: number): PixelCanvas {
  const oak = OAKS[variant % OAKS.length] ?? OAKS[0];
  if (!oak) throw new Error('no oak');
  return broadleafTree(TILE_PX * 2, oak, rng);
}

const GIANTS: readonly (readonly Bough[])[] = [
  [
    { x: 23, y: 11.8, rx: 14.3, ry: 11.4 },
    { x: 11, y: 16.8, rx: 11.6, ry: 10.2 },
    { x: 37, y: 17.3, rx: 11.6, ry: 10.2 },
    { x: 17, y: 25.8, rx: 13.2, ry: 10.8 },
    { x: 32, y: 26.3, rx: 12.7, ry: 10.2 },
  ],
  [
    { x: 17, y: 12.3, rx: 12.7, ry: 10.8 },
    { x: 32, y: 12.8, rx: 12.1, ry: 10.2 },
    { x: 9.5, y: 21.8, rx: 9.9, ry: 9.6 },
    { x: 38, y: 22.8, rx: 10.5, ry: 9.6 },
    { x: 24, y: 24.8, rx: 14.3, ry: 12 },
  ],
];

/** The big forest tree: a 48×48 crown that spreads past its 2-tile trunk footprint. */
function giantTree(rng: Rng, variant: number): PixelCanvas {
  const boughs = GIANTS[variant % GIANTS.length] ?? [];
  const trunk = { left: 20, width: 8, top: 32, bottom: 47 };
  return broadleafTree(TILE_PX * 3, { boughs, trunk }, rng, 1.15);
}

const PINES: readonly (readonly Tier[])[] = [
  [
    { top: 0, foot: 8, half: 5 },
    { top: 4, foot: 14, half: 8.2 },
    { top: 9, foot: 20, half: 11.2 },
    { top: 14, foot: 26, half: 13.6 },
  ],
  [
    { top: 0, foot: 7, half: 4 },
    { top: 3, foot: 12, half: 6.4 },
    { top: 7, foot: 17, half: 8.6 },
    { top: 12, foot: 22, half: 10.4 },
    { top: 16, foot: 27, half: 12 },
  ],
];

function bigPine(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX * 2, TILE_PX * 2);
  paintBarkTrunk(canvas, { left: 14, width: 4, top: 22, bottom: 31 }, PALETTE.bark, rng);
  paintPine(canvas, 16, PINES[variant % PINES.length] ?? [], PALETTE.pine, rng);
  shadeUnderCrown(canvas, PALETTE.bark, 2);
  return canvas;
}

/** A young round tree, and a slim birch. */
function smallTree(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX * 2);
  if (variant === 1) {
    paintBarkTrunk(canvas, { left: 7, width: 2, top: 14, bottom: 31 }, PALETTE.birch, rng);
    for (const [x, y] of [
      [7, 22],
      [8, 25],
      [7, 28],
    ] as const) {
      setPixel(canvas, x, y, PALETTE.birch.outline);
    }
    const boughs = [
      { x: 8, y: 6.5, rx: 5.4, ry: 6.5 },
      { x: 5.6, y: 12, rx: 5.8, ry: 5.9 },
      { x: 10.4, y: 13.5, rx: 5.8, ry: 5.9 },
      { x: 7.6, y: 17, rx: 5.6, ry: 4.7 },
    ];
    paintLeafage(canvas, boughs, PALETTE.leafy, rng, 0.8);
    shadeUnderCrown(canvas, PALETTE.birch, 2);
    return canvas;
  }
  paintBarkTrunk(canvas, { left: 6, width: 3, top: 18, bottom: 31 }, PALETTE.bark, rng);
  const boughs = [
    { x: 8, y: 9, rx: 7.4, ry: 7.3 },
    { x: 5.4, y: 14, rx: 5.8, ry: 5.7 },
    { x: 10.8, y: 14.5, rx: 5.6, ry: 5.7 },
  ];
  paintLeafage(canvas, boughs, PALETTE.oak, rng, 0.85);
  shadeUnderCrown(canvas, PALETTE.bark, 3);
  return canvas;
}

const BUSHES: readonly (readonly Bough[])[] = [
  [
    { x: 8, y: 7.5, rx: 6.6, ry: 5.9 },
    { x: 4.8, y: 11, rx: 5.2, ry: 4.7 },
    { x: 11.2, y: 11.2, rx: 5.2, ry: 4.7 },
  ],
  [
    { x: 5.4, y: 9.4, rx: 5.9, ry: 5.4 },
    { x: 11, y: 10, rx: 5.6, ry: 5.7 },
    { x: 7.8, y: 12, rx: 5.7, ry: 3.9 },
  ],
  [
    { x: 8.4, y: 8, rx: 7.3, ry: 6.1 },
    { x: 7.6, y: 12, rx: 8, ry: 4 },
  ],
];
/** Berries on every third bush (left, top). */
const BERRIES = [
  [5, 8],
  [10, 7],
  [8, 11],
  [12, 11],
  [4, 12],
] as const;

function bush(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  paintLeafage(canvas, BUSHES[variant % BUSHES.length] ?? [], PALETTE.leafy, rng, 0.8);
  if (variant === 2) {
    for (const [x, y] of BERRIES) {
      setPixel(canvas, x, y, PALETTE.flowers.red.petal);
      setPixel(canvas, x, y + 1, PALETTE.flowers.red.shade);
    }
  }
  return canvas;
}

/** `key.0`, `key.1`, …: each painted with its own rng, and told which one it is. */
export function spriteVariants(
  key: string,
  count: number,
  paint: (rng: Rng, variant: number) => PixelCanvas,
): SpriteSource[] {
  return Array.from({ length: count }, (_, i) => {
    const variantKey = `${key}.${String(i)}`;
    return { key: variantKey, frames: [paint(createRng(hashString(variantKey)), i)] };
  });
}

export function paintTreeSprites(): SpriteSource[] {
  return [
    ...spriteVariants('tree_oak', OAKS.length, bigOak),
    ...spriteVariants('tree_giant', GIANTS.length, giantTree),
    ...spriteVariants('tree_pine', PINES.length, bigPine),
    ...spriteVariants('tree_small', 2, smallTree),
    ...spriteVariants('bush', BUSHES.length, bush),
  ];
}
