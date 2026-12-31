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

function branch(rng: Rng): PixelCanvas {
  const canvas = createPixelCanvas(TILE_PX, TILE_PX);
  const bark = PALETTE.bark;
  const leaf = PALETTE.leafy;
  const startY = rng.int(10, 12);
  const endY = rng.int(4, 6);
  // Lit from the top-left: light upper edge, dark underside.
  line(canvas, 2, startY + 1, 13, endY + 1, bark.outline);
  line(canvas, 2, startY, 13, endY, bark.base);
  line(canvas, 3, startY - 1, 12, endY - 1, bark.light);
  const forkX = rng.int(6, 8);
  const forkY = Math.round(startY + ((endY - startY) * (forkX - 2)) / 11);
  line(canvas, forkX, forkY + 1, forkX + 3, forkY + 4, bark.outline);
  line(canvas, forkX, forkY, forkX + 3, forkY + 3, bark.base);
  for (const { cx, cy } of [
    { cx: 13.5, cy: endY - 0.5 },
    { cx: forkX + 3.5, cy: forkY + 4 },
  ]) {
    fillEllipse(canvas, cx, cy, 1.8, 1.4, leaf.dark);
    setPixel(canvas, Math.floor(cx) - 1, Math.floor(cy) - 1, leaf.light);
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
