// Woodland litter (16×16): tree stumps (standing, with rings on the cut) and
// fallen branches (flat on the grass, a few leaves still on).
import { createRng, hashString, type Rng } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillEllipse, TILE_PX } from './paint';
import { PALETTE } from './palette';
import { rimAround } from './timber';

const VARIANTS = 2;

function stump(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const bark = PALETTE.bark;
  const wood = PALETTE.heartwood;
  // The trunk, ridged with bark, spreading into roots.
  for (let y = 7; y <= 14; y++) {
    const spread = y >= 14 ? 3 : y >= 13 ? 2 : y >= 11 ? 1 : 0;
    const [from, to] = [4 - spread, 11 + spread - (variant === 1 ? 1 : 0)];
    for (let x = from; x <= to; x++) {
      const across = (x - from) / (to - from);
      const lit = across < 0.3 ? bark.light : across < 0.66 ? bark.base : bark.dark;
      setPixel(canvas, x, y, (x * 5 + variant) % 3 === 0 && y > 9 ? bark.dark : lit);
    }
  }
  // Between the roots, the ground's shade.
  for (const x of variant === 0 ? [5, 10] : [4, 9]) setPixel(canvas, x, 14, bark.outline);
  // The cut, seen from above: a rim of bark, then rings round the heart.
  fillEllipse(canvas, 8, 6.5, 5, 3, bark.highlight);
  fillEllipse(canvas, 8, 6.7, 4.4, 2.5, wood.base);
  fillEllipse(canvas, 7.7, 6.5, 3.2, 1.8, wood.dark);
  fillEllipse(canvas, 7.7, 6.5, 2.5, 1.3, wood.light);
  setPixel(canvas, 7, 6, wood.dark);
  setPixel(canvas, 5, 5, wood.highlight);
  setPixel(canvas, 6, 5, wood.highlight);
  // Moss on one, a pair of toadstools by the other.
  if (variant === 0) {
    for (const [x, y] of [
      [10, 9],
      [11, 9],
      [11, 10],
      [10, 10],
      [12, 12],
      [12, 13],
    ] as const) {
      setPixel(canvas, x, y, rng.chance(0.5) ? PALETTE.moss.light : PALETTE.moss.base);
    }
  }
  rimAround(canvas);
  if (variant === 1) {
    const { quilt, paper } = PALETTE;
    fillRect(canvas, 11, 10, 4, 1, quilt.light);
    fillRect(canvas, 10, 11, 6, 1, quilt.base);
    setPixel(canvas, 12, 10, paper.base);
    setPixel(canvas, 14, 11, paper.base);
    fillRect(canvas, 12, 12, 2, 3, paper.base);
    fillRect(canvas, 13, 12, 1, 3, paper.line);
  }
  return canvas;
}

function line(canvas: PixelCanvas, x0: number, y0: number, x1: number, y1: number, c: Rgba): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    setPixel(canvas, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), c);
  }
}

/** A fallen branch: thick at the broken end, tapering to twigs with a few leaves still on. */
function branch(rng: Rng, variant: number): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const { dark, base, light } = PALETTE.bark;
  const leaf = PALETTE.leafy;
  const from = rng.int(11, 12);
  const to = rng.int(4, 5);
  const rowAt = (x: number): number =>
    Math.round(from + ((to - from) * (x - 1)) / 12 + Math.sin(x * 0.7 + variant * 2) * 0.7);
  // Twigs first, behind: one up, one down.
  const [up, down] = variant === 0 ? [5, 8] : [8, 4];
  line(canvas, up, rowAt(up), up + 1, rowAt(up) - 4, base);
  line(canvas, down, rowAt(down), down + 4, rowAt(down) + 3, dark);
  for (let x = 1; x <= 13; x++) {
    const thick = x < 6 ? 3 : x < 11 ? 2 : 1;
    const y = rowAt(x);
    for (let d = 0; d < thick; d++) {
      setPixel(canvas, x, y + d, d === 0 ? light : d === thick - 1 && thick > 1 ? dark : base);
    }
  }
  // The broken end, pale inside.
  setPixel(canvas, 1, rowAt(1), PALETTE.heartwood.light);
  setPixel(canvas, 1, rowAt(1) + 1, PALETTE.heartwood.base);
  rimAround(canvas);
  for (const [x, y] of [
    [13, rowAt(13) - 1],
    [up + 1, rowAt(up) - 5],
    [down + 4, rowAt(down) + 3],
  ] as const) {
    fillRect(canvas, x - 1, y, 3, 2, leaf.dark);
    fillRect(canvas, x - 1, y, 2, 1, leaf.light);
    setPixel(canvas, x, y - 1, leaf.base);
    setPixel(canvas, x + 1, y, leaf.base);
  }
  return canvas;
}

function variants(key: string, paint: (rng: Rng, variant: number) => PixelCanvas): SpriteSource[] {
  return Array.from({ length: VARIANTS }, (_, i) => {
    const variantKey = `${key}.${String(i)}`;
    return { key: variantKey, frames: [paint(createRng(hashString(variantKey)), i)] };
  });
}

export function paintDeadwoodSprites(): SpriteSource[] {
  return [...variants('stump', stump), ...variants('branch', branch)];
}
