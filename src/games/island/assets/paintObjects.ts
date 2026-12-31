// Natural objects. Standing sprites keep their base on the bottom row: the trees and bushes
// (`paintTrees.ts`), 16×16 rocks, and flowers that sway (4-frame strips).
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { paintTreeSprites, spriteVariants } from './paintTrees';
import { PALETTE } from './palette';
import { crack, paintStone, type Lump } from './stonework';
import { rimAround } from './timber';

/** Frames in every animated object strip (one counter drives them all). */
export const FLOWER_FRAME_COUNT = 4;
/** Flower head offsets per frame: rest, lean right, rest, lean left. */
const SWAY_OFFSETS = [0, 1, 0, -1] as const;

const rngFor = (key: string): Rng => createRng(hashString(key));

/** A boulder, a big one with a small one, a low flat one, and a mossy one. */
const ROCKS: readonly { readonly lumps: readonly Lump[]; readonly mossy: number }[] = [
  {
    lumps: [
      { x: 10.6, y: 9.4, rx: 4.2, ry: 4.6 },
      { x: 6.4, y: 10, rx: 5.2, ry: 4.8 },
    ],
    mossy: 0,
  },
  {
    lumps: [
      { x: 6.4, y: 8.4, rx: 5.2, ry: 5.8 },
      { x: 11.8, y: 11.8, rx: 3.2, ry: 2.9 },
    ],
    mossy: 0,
  },
  {
    lumps: [
      { x: 10.8, y: 9.6, rx: 4, ry: 3.8 },
      { x: 6, y: 11.2, rx: 4.8, ry: 3.6 },
    ],
    mossy: 0,
  },
  {
    lumps: [
      { x: 8.6, y: 9.4, rx: 6, ry: 5.2 },
      { x: 4, y: 12.2, rx: 2.8, ry: 2.4 },
    ],
    mossy: 0.72,
  },
];

function rock(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const { lumps, mossy } = ROCKS[variant % ROCKS.length] ?? { lumps: [], mossy: 0 };
  paintStone(canvas, lumps, PALETTE.rock, rng, mossy);
  if (variant === 0) crack(canvas, 9, 7, [0, 1, 0, -1, 0], PALETTE.rock);
  if (variant === 3) crack(canvas, 6, 10, [0, -1, 0], PALETTE.rock);
  rimAround(canvas);
  return canvas;
}

interface FlowerColors {
  readonly petal: Rgba;
  readonly shade: Rgba;
}

/** Three plus-shaped flowers on short stems; heads sway one pixel per frame. */
function flowerFrames(colors: FlowerColors, center: Rgba, rng: Rng): PixelCanvas[] {
  const spots = [
    { x: rng.int(3, 5), y: rng.int(4, 6) },
    { x: rng.int(10, 12), y: rng.int(3, 5) },
    { x: rng.int(6, 9), y: rng.int(10, 11) },
  ];
  return SWAY_OFFSETS.map((sway) => {
    const canvas = createPixelCanvas(TILE_PX, TILE_PX);
    for (const { x, y } of spots) {
      setPixel(canvas, x - 1, y + 3, PALETTE.grass.dark);
      setPixel(canvas, x + 1, y + 3, PALETTE.grass.dark);
      setPixel(canvas, x, y + 3, PALETTE.stem);
      setPixel(canvas, x + sway, y + 2, PALETTE.stem);
      const hx = x + sway;
      setPixel(canvas, hx - 1, y, colors.petal);
      setPixel(canvas, hx, y - 1, colors.petal);
      setPixel(canvas, hx + 1, y, colors.shade);
      setPixel(canvas, hx, y + 1, colors.shade);
      setPixel(canvas, hx, y, center);
    }
    return canvas;
  });
}

function grassTuft(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const { outline, dark, light } = PALETTE.grass;
  const blades: readonly (readonly [number, number])[] = [
    [-2, 2],
    [-1, 3],
    [0, 4],
    [1, 3],
    [2, 2],
  ];
  for (let i = 0; i < 2; i++) {
    const x = rng.int(3, 11);
    const y = rng.int(8, 13);
    for (const [dx, height] of blades) {
      for (let h = 0; h < height; h++) {
        const tone = h === height - 1 ? light : h === 0 ? outline : dark;
        setPixel(canvas, x + dx, y - h, tone);
      }
    }
  }
  return canvas;
}

function flowers(key: string, colors: FlowerColors, center: Rgba): SpriteSource {
  return { key, frames: flowerFrames(colors, center, rngFor(key)) };
}

export function paintObjectSprites(): SpriteSource[] {
  const f = PALETTE.flowers;
  return [
    ...paintTreeSprites(),
    ...spriteVariants('rock', ROCKS.length, rock),
    flowers('flower_red', f.red, f.centerWarm),
    flowers('flower_yellow', f.yellow, f.centerDark),
    flowers('flower_blue', f.blue, PALETTE.foam.bright),
    flowers('flower_white', f.white, f.centerWarm),
    { key: 'grass_tuft', frames: [grassTuft(rngFor('grass_tuft'))] },
  ];
}
