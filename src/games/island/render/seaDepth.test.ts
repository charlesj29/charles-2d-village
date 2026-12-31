import { describe, expect, it } from 'vitest';
import { TileId } from '../core/world/tiles';
import { ISLAND_CONFIG } from '../core/config';
import { depthAt } from './openLake';
import { lakeDepth, SEA_SAMPLES_PER_TILE, seaDepth } from './seaDepth';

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

describe('how deep the lake is', () => {
  const SIZE = 14;
  const { shoreTiles } = ISLAND_CONFIG.render.lake;
  /** A lake three tiles in from every side, with whatever `other` says on it. */
  function lake(other: (x: number, y: number) => number | null, brook: readonly number[] = []) {
    const terrain = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      const inside = x >= 3 && x < SIZE - 3 && y >= 3 && y < SIZE - 3;
      return other(x, y) ?? (inside ? TileId.LakeWater : TileId.Sand);
    });
    const depth = lakeDepth({ width: SIZE, height: SIZE, terrain }, new Set(brook));
    return (x: number, y: number): number => depthAt(depth, x, y);
  }

  it('starts on the beach all round, corners of land too, so its waterline never breaks off', () => {
    // A tongue of sand into the lake from the top.
    const at = lake((x, y) => (x >= 6 && x < 8 && y < 6 ? TileId.Sand : null));
    for (let along = 3; along <= 11; along += 0.25) {
      expect(at(3, along)).toBeLessThan(shoreTiles);
      expect(at(along, 11)).toBeLessThan(shoreTiles);
    }
    for (const [x, y] of [
      [6, 6],
      [8, 6],
      [7, 6],
      [6, 4.5],
    ] as const) {
      expect(at(x, y), `${String(x)},${String(y)}`).toBeLessThan(shoreTiles);
    }
    expect(at(7, 8.5)).toBeGreaterThan(shoreTiles);
  });

  it('is as deep under the dock as beside it', () => {
    const dock = lake((x, y) => (x === 7 && y >= 6 && y < 11 ? TileId.Dock : null));
    const open = lake(() => null);
    expect(dock(7.5, 8)).toBeCloseTo(open(7.5, 8), 5);
  });

  it('has no bar of sand across the mouth of the brook', () => {
    const brook = [0, 1, 2].map((y) => y * SIZE + 7);
    expect(lake(() => null)(7.5, 3)).toBeLessThan(0.3);
    expect(lake(() => null, brook)(7.5, 3.3)).toBeGreaterThan(0.4);
  });
});
