import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { paintIslandSprites } from './islandSprites';
import { PALETTE } from './palette';

const sprites = new Map(paintIslandSprites().map((s) => [s.key, s.frames[0]]));

function sprite(key: string): PixelCanvas {
  const canvas = sprites.get(key);
  if (!canvas) throw new Error(`missing ${key}`);
  return canvas;
}

function count(canvas: PixelCanvas, colour: Rgba): number {
  let found = 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (getPixel(canvas, x, y).every((part, i) => part === colour[i])) found++;
    }
  }
  return found;
}

describe('village things', () => {
  it('keeps real window glass in the lamp, so it glows at night', () => {
    expect(count(sprite('lamp_post'), PALETTE.cabin.glass)).toBeGreaterThan(15);
  });

  it.each(['path_lantern', 'stone_lantern'])('keeps it in the %s too', (key) => {
    expect(count(sprite(key), PALETTE.cabin.glass)).toBeGreaterThan(5);
  });

  it("paints the stall's produce in the colours the seasons turn into other fruit", () => {
    const stall = sprite('market_stall');
    for (const fruit of [
      PALETTE.flowers.red.petal,
      PALETTE.flowers.yellow.petal,
      PALETTE.moss.light,
    ]) {
      expect(count(stall, fruit)).toBeGreaterThan(15);
    }
  });

  it('gives the closed stall the size of the open one, as they swap in place', () => {
    const [open, closed] = [sprite('market_stall'), sprite('market_stall_closed')];
    expect([closed.width, closed.height]).toEqual([open.width, open.height]);
  });

  it('joins fence pieces: rails meet at the tile edges, row for row', () => {
    const [left, right] = [sprite('fence_e'), sprite('fence_w')];
    for (let y = 0; y < left.height; y++) {
      expect(getPixel(left, left.width - 1, y), `row ${String(y)}`).toEqual(getPixel(right, 0, y));
    }
  });

  it('stands everything on the ground (its lowest rows)', () => {
    for (const key of [
      'well',
      'bench',
      'lamp_post',
      'mailbox',
      'barrel',
      'crate',
      'sign',
      'log_stool',
    ]) {
      const canvas = sprite(key);
      const lowest = [1, 2].some((up) =>
        Array.from({ length: canvas.width }, (_, x) => x).some((x) =>
          isOpaqueAt(canvas, x, canvas.height - up),
        ),
      );
      expect(lowest, key).toBe(true);
    }
  });
});
