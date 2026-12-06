import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { createGameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { festivalTreeSpot } from './festivalTreeSpot';

const SEEDS = [46, 1, 7, 14, ISLAND_CONFIG.generation.authoringSeed];

describe('the winter festival tree', () => {
  it.each([...SEEDS, 37])(
    'stands on open grass by the plaza, on no one\u2019s place (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), ISLAND_CONFIG);
      const places = state.routinePlaces;
      const tree = state.festivalTree;
      // (Chosen at the start: the same spot every time, clear of the kid's snowman.)
      const snowman = state.playmates?.snowman;
      const keepClear = snowman
        ? [{ x: snowman.spot % state.world.width, y: Math.floor(snowman.spot / state.world.width) }]
        : [];
      expect(tree).toEqual(festivalTreeSpot(state.world, places, keepClear));
      for (const k of keepClear) {
        if (tree)
          expect(Math.max(Math.abs(k.x - tree.x), Math.abs(k.y - tree.y))).toBeGreaterThan(1);
      }
      expect(tree).not.toBeNull();
      if (!tree) return;
      const i = toIndex(state.world, tree.x, tree.y);
      expect(state.world.blocked[i]).toBe(0);
      expect(state.world.terrain[i]).toBe(TileId.Grass);
      const near = (t: { x: number; y: number }): boolean =>
        Math.max(Math.abs(t.x - tree.x), Math.abs(t.y - tree.y)) <= 1;
      expect(places.gather.some((s) => near(s.tile))).toBe(false);
      expect(places.festival.floor.some((e) => near(e.goal))).toBe(false);
      expect(places.festival.poles.flat().some((p) => p.x === tree.x && p.y === tree.y)).toBe(
        false,
      );
      const well = places.well?.tile;
      if (well)
        expect(Math.max(Math.abs(well.x - tree.x), Math.abs(well.y - tree.y))).toBeLessThanOrEqual(
          5,
        );
    },
  );
});
