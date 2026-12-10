import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { crabSpots, dragonflySpots, frogSpots, owlTree } from './critterSpots';

const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

describe('where the small visitors sit', () => {
  it.each(SEEDS)(
    'dragonflies over the lake shallows by the shore, spread out (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const { count, minSpacingTiles } = ISLAND_CONFIG.dragonflies;
      const spots = dragonflySpots(world, count, minSpacingTiles);
      expect(spots.length).toBeGreaterThan(0);
      expect(spots.length).toBeLessThanOrEqual(count);
      const at = (x: number, y: number): number | undefined => world.terrain[toIndex(world, x, y)];
      for (const spot of spots) {
        expect(at(spot.x, spot.y)).toBe(TileId.LakeShallow);
        const around = [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ].map(([dx = 0, dy = 0]) => at(spot.x + dx, spot.y + dy));
        expect(around.some((id) => id !== TileId.LakeShallow && id !== TileId.LakeWater)).toBe(
          true,
        );
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++)
            expect(at(spot.x + dx, spot.y + dy)).not.toBe(TileId.Dock);
        }
      }
      for (const a of spots) {
        for (const b of spots) {
          if (a === b) continue;
          expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(
            minSpacingTiles,
          );
        }
      }
    },
  );

  it.each(SEEDS)('the owl in a tree near the well (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const tree = owlTree(world);
    const well = world.objects.find((o) => o.kind === 'well');
    if (!tree || !well) throw new Error('no owl tree');
    expect(tree.kind.startsWith('tree_')).toBe(true);
    expect(Math.hypot(tree.x - well.x, tree.y - well.y)).toBeLessThanOrEqual(14);
  });

  it.each(SEEDS)('frogs on open shore beside the lake, spread out (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const spots = frogSpots(world);
    expect(spots.length).toBeGreaterThan(0);
    for (const { tile, water } of spots) {
      const i = toIndex(world, tile.x, tile.y);
      expect([TileId.Grass, TileId.Sand]).toContain(world.terrain[i]);
      expect(world.blocked[i]).toBe(0);
      expect([TileId.LakeShallow, TileId.LakeWater]).toContain(
        world.terrain[toIndex(world, water.x, water.y)],
      );
      expect(Math.abs(tile.x - water.x) + Math.abs(tile.y - water.y)).toBe(1);
      // Clear of the busy shore by the dock.
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const t = world.terrain[toIndex(world, tile.x + dx, tile.y + dy)];
          expect(t).not.toBe(TileId.Dock);
        }
      }
    }
    for (const a of spots) {
      for (const b of spots) {
        if (a === b) continue;
        expect(
          Math.max(Math.abs(a.tile.x - b.tile.x), Math.abs(a.tile.y - b.tile.y)),
        ).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it.each(SEEDS)('crabs on open sand beside the sea, spread out (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const spots = crabSpots(world);
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.length).toBeLessThanOrEqual(3);
    const sea = (x: number, y: number): boolean =>
      [TileId.ShallowSea, TileId.DeepSea].some((id) => world.terrain[toIndex(world, x, y)] === id);
    for (const { tile, along } of spots) {
      const i = toIndex(world, tile.x, tile.y);
      expect(world.terrain[i]).toBe(TileId.Sand);
      expect(world.blocked[i]).toBe(0);
      // The sea lies across the way it scuttles.
      const across =
        along === 'x'
          ? [
              [0, -1],
              [0, 1],
            ]
          : [
              [-1, 0],
              [1, 0],
            ];
      expect(across.some(([dx = 0, dy = 0]) => sea(tile.x + dx, tile.y + dy))).toBe(true);
    }
    for (const a of spots) {
      for (const b of spots) {
        if (a === b) continue;
        expect(
          Math.max(Math.abs(a.tile.x - b.tile.x), Math.abs(a.tile.y - b.tile.y)),
        ).toBeGreaterThanOrEqual(8);
      }
    }
  });
});
