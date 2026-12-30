import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { eventGround } from '../game/eventGround';
import { createGameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import { meadowTiles } from './meadows';

const SETTINGS = ISLAND_CONFIG.meadows;

describe.each([ISLAND_CONFIG.generation.authoringSeed, 7, 12])('the meadows of seed %i', (seed) => {
  const world = generateValidWorld(seed);
  const state = createGameState(world, ISLAND_CONFIG);
  const events = eventGround(state);
  const tiles = meadowTiles(world, events, SETTINGS);
  const indexes = new Set(tiles.map(({ x, y }) => toIndex(world, x, y)));

  it('grow in drifts of a fair size, the same every time', () => {
    expect(tiles.length).toBeGreaterThan(200);
    const sizes = new Map<number, number>();
    for (const { drift } of tiles) sizes.set(drift, (sizes.get(drift) ?? 0) + 1);
    expect(Math.min(...sizes.values())).toBeGreaterThanOrEqual(SETTINGS.leastTiles);
    expect(meadowTiles(world, events, SETTINGS)).toEqual(tiles);
  });

  it('keep to open grass, off the ground the days need', () => {
    for (const tile of indexes) {
      expect(world.terrain[tile]).toBe(TileId.Grass);
      expect(world.blocked[tile]).toBe(0);
      expect(events.has(tile)).toBe(false);
    }
    for (const { lush } of tiles) {
      expect(lush).toBeGreaterThan(0);
      expect(lush).toBeLessThanOrEqual(1);
    }
  });

  it('keep their distance from buildings', () => {
    const round = SETTINGS.fromBuildings;
    for (const { kind, x, y } of world.objects) {
      const { category, footprint } = OBJECT_REGISTRY[kind];
      if (category !== 'building') continue;
      const near = tiles.filter(
        (tile) =>
          tile.x >= x - round &&
          tile.x < x + footprint.width + round &&
          tile.y >= y - round &&
          tile.y < y + footprint.height + round,
      );
      expect(near).toEqual([]);
    }
  });

  it('leave the playground, the picnic and the harvest table free', () => {
    for (const tile of state.playmates?.playground ?? []) expect(events.has(tile)).toBe(true);
    const spots = [state.picnic?.blanket, ...(state.harvest.place?.table ?? [])];
    for (const spot of spots) {
      if (spot) expect(events.has(toIndex(world, spot.x, spot.y))).toBe(true);
    }
  });
});
