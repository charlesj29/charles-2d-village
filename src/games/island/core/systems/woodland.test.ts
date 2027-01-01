import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { eventGround } from '../game/eventGround';
import { createGameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { villageTiles } from '../world/village';
import { forestDepth, forestFloor, forestTiles } from './woodland';

const SETTINGS = ISLAND_CONFIG.woodland;

describe.each([ISLAND_CONFIG.generation.authoringSeed, 7, 12])('the forest of seed %i', (seed) => {
  const world = generateValidWorld(seed);
  const depth = forestDepth(world, SETTINGS);
  const events = eventGround(createGameState(world, ISLAND_CONFIG));
  const floor = forestFloor(world, depth, events, SETTINGS);

  it('is deepest among the trees, and nowhere far from one', () => {
    const trees = world.objects.filter(({ kind }) => OBJECT_REGISTRY[kind].category === 'tree');
    depth.forEach((here, tile) => {
      expect(here).toBeGreaterThanOrEqual(0);
      expect(here).toBeLessThanOrEqual(1);
      if (here < SETTINGS.plantsFrom) return;
      const [x, y] = [tile % world.width, Math.floor(tile / world.width)];
      const nearest = Math.min(...trees.map((tree) => Math.hypot(tree.x - x, tree.y - y)));
      expect(nearest).toBeLessThanOrEqual(SETTINGS.crownTiles * 2);
    });
    expect(Math.max(...depth)).toBe(1);
  });

  it('leaves the village its bright lawns', () => {
    if (!world.village) throw new Error('no village');
    for (const tile of villageTiles(world.village, world)) expect(depth[tile]).toBe(0);
  });

  it('has plants on open grass only, off the ground the days need', () => {
    expect(floor.length).toBeGreaterThan(40);
    for (const { x, y } of floor) {
      const tile = toIndex(world, x, y);
      expect(world.terrain[tile]).toBe(TileId.Grass);
      expect(events.has(tile)).toBe(false);
      const object = world.objects[world.occupancy[tile] ?? -1];
      if (object) expect(['flower', 'grass']).toContain(OBJECT_REGISTRY[object.kind].category);
    }
  });

  it('is the same every time, and no meadow reaches into it', () => {
    expect(forestFloor(world, depth, events, SETTINGS)).toEqual(floor);
    const forest = forestTiles(depth, SETTINGS);
    for (const { x, y } of floor) expect(forest.has(toIndex(world, x, y))).toBe(true);
  });
});

it('counts no shade for trees planted in the open', () => {
  const planted = Array.from({ length: 6 }, (_, i) => {
    return { id: i, kind: 'tree_blossom' as const, x: 2 + i, y: 3 };
  });
  const depth = forestDepth({ width: 12, height: 8, objects: planted, village: null }, SETTINGS);
  expect(Math.max(...depth)).toBe(0);
});
