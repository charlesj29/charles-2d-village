import { describe, expect, it } from 'vitest';
import { TileId } from '../core/world/tiles';
import { openLake } from './openLake';

const SIZE = 12;
const TILE = 16;
/** A lake two tiles in from every side. */
const terrain = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => {
  const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
  return x >= 2 && x < 10 && y >= 2 && y < 10 ? TileId.LakeWater : TileId.Sand;
});
const isOpen = openLake({ width: SIZE, height: SIZE, terrain }, TILE);

describe('the open lake', () => {
  it('is its middle, and most of an edge tile', () => {
    expect(isOpen(6 * TILE, 6 * TILE)).toBe(true);
    expect(isOpen(3 * TILE - 1, 6 * TILE)).toBe(true);
  });

  it('is not the beach that reaches over its edge and corners', () => {
    expect(isOpen(2 * TILE + 3, 6 * TILE)).toBe(false);
    expect(isOpen(2 * TILE + 6, 2 * TILE + 6)).toBe(false);
    expect(isOpen(TILE, 6 * TILE)).toBe(false);
  });
});
