import { describe, expect, it } from 'vitest';
import { TileId } from '../core/world/tiles';
import { SEA_SAMPLES_PER_TILE, seaDepth } from './seaDepth';

/** A square of sea with whatever `land` says on it. */
function depths(size: number, land: (x: number, y: number) => number | null) {
  const terrain = Uint8Array.from(
    { length: size * size },
    (_, i) => land(i % size, Math.floor(i / size)) ?? TileId.DeepSea,
  );
  const depth = seaDepth({ width: size, height: size, terrain });
  const at = (x: number, y: number): number =>
    depth.tiles[y * SEA_SAMPLES_PER_TILE * depth.width + x * SEA_SAMPLES_PER_TILE] ?? NaN;
  return { depth, at };
}

describe('how deep the sea is', () => {
  it('is nothing on land and grows with every tile from the shore', () => {
    const { at } = depths(24, (x) => (x < 6 ? TileId.Sand : null));
    expect(at(2, 12)).toBe(0);
    for (let x = 7; x < 20; x++) expect(at(x + 1, 12)).toBeGreaterThan(at(x, 12));
    expect(at(16, 12)).toBeCloseTo(10.5, 1);
  });

  it('is measured straight across, so it rounds a small island evenly', () => {
    const { at } = depths(31, (x, y) => (x === 15 && y === 15 ? TileId.Grass : null));
    // A 6-8-10 triangle: as deep as ten tiles straight out.
    expect(at(21, 23)).toBeCloseTo(at(25, 15), 0);
    expect(at(5, 15)).toBeGreaterThan(8.5);
  });

  it('counts the lake as land: only the sea has a shore here', () => {
    const { at } = depths(12, () => TileId.LakeWater);
    expect(at(6, 6)).toBe(0);
  });

  it('copes with nothing but sea', () => {
    const { depth } = depths(6, () => null);
    expect([...depth.tiles].every((value) => value > 100)).toBe(true);
  });
});
