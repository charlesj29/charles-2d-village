import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { paintTreeSprites } from './paintTrees';
import { seasonColour } from './seasonColours';

const trees = paintTreeSprites().map(({ key, frames }) => {
  const canvas = frames[0];
  if (!canvas) throw new Error(`${key} has no picture`);
  return { key, canvas };
});

function pixels(canvas: PixelCanvas): number[] {
  const found: number[] = [];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (!isOpaqueAt(canvas, x, y)) continue;
      const [r, g, b] = getPixel(canvas, x, y);
      found.push((r << 16) | (g << 8) | b);
    }
  }
  return found;
}

function silhouette(canvas: PixelCanvas): string {
  let shape = '';
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) shape += isOpaqueAt(canvas, x, y) ? '#' : '.';
  }
  return shape;
}

describe('trees and bushes', () => {
  it('gives every variant its own shape', () => {
    expect(new Set(trees.map(({ canvas }) => silhouette(canvas))).size).toBe(trees.length);
  });

  it('stands trees on the bottom row, all in one piece from crown to root', () => {
    for (const { key, canvas } of trees.filter((tree) => tree.key.startsWith('tree_'))) {
      const rows = Array.from({ length: canvas.height }, (_, y) =>
        Array.from({ length: canvas.width }, (_, x) => isOpaqueAt(canvas, x, y)).some(Boolean),
      );
      expect(rows.at(-1), key).toBe(true);
      expect(rows.slice(rows.indexOf(true)).every(Boolean), key).toBe(true);
    }
  });

  it('uses only colours the seasons know (the palette ramps)', () => {
    const { oak, pine, leafy, bark, birch, flowers } = PALETTE;
    const known = new Set(
      [oak, pine, leafy, bark, birch, flowers.red]
        .flatMap((ramp) => Object.values(ramp))
        .map(([r, g, b]) => (r << 16) | (g << 8) | b),
    );
    for (const { key, canvas } of trees) {
      expect(pixels(canvas).filter((rgb) => !known.has(rgb)).length, key).toBe(0);
    }
  });

  it('carries snow in winter, with some green still showing', () => {
    for (const { key, canvas } of trees) {
      const all = pixels(canvas);
      const snowy = all.filter((rgb) => {
        const turned = seasonColour('winter', key, rgb);
        return turned !== null && ((turned >> 8) & 0xff) > 200;
      });
      expect(snowy.length / all.length, key).toBeGreaterThan(0.12);
      expect(snowy.length / all.length, key).toBeLessThan(0.75);
    }
  });
});
