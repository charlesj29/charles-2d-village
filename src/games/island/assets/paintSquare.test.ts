import { describe, expect, it } from 'vitest';
import { getPixel, isOpaqueAt } from '@/shared/render/pixelCanvas';
import { TILE_PX } from './paint';
import { KERB_SIDES, paintSquareSprites, squareKerbKey, squareTileKey } from './paintSquare';

const sprites = new Map(paintSquareSprites().map((s) => [s.key, s.frames[0]]));

describe("the square's cobbles", () => {
  it('cover every tile the paving can take, whichever side of the middle the well stands', () => {
    // (The square reaches four tiles either side of its middle; the well starts there or one left.)
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -4; dx <= 5; dx++) {
        const tile = sprites.get(squareTileKey(dx, dy) ?? '');
        expect(tile, `${String(dx)},${String(dy)}`).toBeDefined();
        if (!tile) continue;
        for (let i = 0; i < TILE_PX; i++) expect(isOpaqueAt(tile, i, i)).toBe(true);
      }
    }
    expect(squareTileKey(6, 0)).toBeNull();
    expect(squareTileKey(0, 3)).toBeNull();
  });

  it('have a kerb for each side, lying along that edge only', () => {
    const middle = TILE_PX / 2;
    const edges = { n: [middle, 1], e: [14, middle], s: [middle, 14], w: [1, middle] } as const;
    for (const side of KERB_SIDES) {
      const kerb = sprites.get(squareKerbKey(side));
      if (!kerb) throw new Error('no kerb');
      for (const other of KERB_SIDES) {
        const [x, y] = edges[other];
        expect(getPixel(kerb, x, y)[3] > 0, `${side} at ${other}`).toBe(side === other);
      }
    }
  });
});
