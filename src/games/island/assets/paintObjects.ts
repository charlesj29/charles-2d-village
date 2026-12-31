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
import { paintClumps, type Clump } from './foliage';
import { TILE_PX } from './paint';
import { paintTreeSprites, spriteVariants } from './paintTrees';
import { PALETTE } from './palette';

/** Frames in every animated object strip (one counter drives them all). */
export const FLOWER_FRAME_COUNT = 4;
/** Flower head offsets per frame: rest, lean right, rest, lean left. */
const SWAY_OFFSETS = [0, 1, 0, -1] as const;

const rngFor = (key: string): Rng => createRng(hashString(key));

/** Jitters clump centres a little so variants of the same tree differ. */
function jitter(clumps: readonly Clump[], rng: Rng, amount: number): Clump[] {
  return clumps.map((clump) => ({
    cx: clump.cx + rng.range(-amount, amount),
    cy: clump.cy + rng.range(-amount, amount),
    r: clump.r + rng.range(-amount / 2, amount / 2),
  }));
}

function rock(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const clumps: Clump[] = [
    { cx: 6, cy: 9.5, r: 4.5 },
    { cx: 10.5, cy: 10.5, r: 4.5 },
    { cx: 8, cy: 8.5, r: 4.5 },
  ];
  paintClumps(canvas, jitter(clumps, rng, 0.5), PALETTE.rock);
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
    ...spriteVariants('rock', 2, rock),
    flowers('flower_red', f.red, f.centerWarm),
    flowers('flower_yellow', f.yellow, f.centerDark),
    flowers('flower_blue', f.blue, PALETTE.foam.bright),
    flowers('flower_white', f.white, f.centerWarm),
    { key: 'grass_tuft', frames: [grassTuft(rngFor('grass_tuft'))] },
  ];
}
