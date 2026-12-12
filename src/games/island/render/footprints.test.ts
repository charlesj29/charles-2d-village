import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { generateValidWorld } from '../core/generation/testUtils';
import { takesPrints } from '../core/world/snowGround';
import { TileId } from '../core/world/tiles';
import { printFrame, stepPrint } from './footprints';

const TILE = ISLAND_CONFIG.map.tileSizePx;

describe('footprints in the snow', () => {
  it('leaves left and right prints to either side of the way you walk', () => {
    const left = stepPrint(100, 100, 'down', 0, 4);
    const right = stepPrint(100, 100, 'down', 1, 4);
    expect(left.along).toBe(true);
    expect(right.x - left.x).toBe(4);
    expect(left.y).toBe(right.y);
    const across = [stepPrint(100, 100, 'right', 0, 4), stepPrint(100, 100, 'right', 1, 4)];
    expect(across.map((p) => p.along)).toEqual([false, false]);
    expect(across[0]?.x).toBe(across[1]?.x);
    expect(across[0]?.y).not.toBe(across[1]?.y);
  });

  it('fills them in again: fresh, older, faint, gone', () => {
    expect([0, 10, 25, 45, 50].map((age) => printFrame(age, 50, 3))).toEqual([0, 0, 1, 2, null]);
  });

  it('only on the snowy grass', () => {
    const world = generateValidWorld(46);
    const find = (id: number) => {
      const index = world.terrain.findIndex((t) => t === id);
      return {
        x: ((index % world.width) + 0.5) * TILE,
        y: (Math.floor(index / world.width) + 0.5) * TILE,
      };
    };
    const grass = find(TileId.Grass);
    const path = find(TileId.Path);
    expect(takesPrints(world, grass.x, grass.y, TILE)).toBe(true);
    expect(takesPrints(world, path.x, path.y, TILE)).toBe(false);
    expect(takesPrints(world, -5, -5, TILE)).toBe(false);
  });
});
