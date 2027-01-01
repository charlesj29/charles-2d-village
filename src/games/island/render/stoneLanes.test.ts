import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../core/config';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { villageTiles } from '../core/world/village';
import { getDoorFrontTile } from '../core/world/world';
import { stoneLanes } from './stoneLanes';

const world = loadBakedIsland();
const settings = ISLAND_CONFIG.render.stoneLanes;
const stones = stoneLanes(world, settings);
// (Kept as 32-bit floats.)
const most = Math.fround(settings.village);

describe('the stone lanes', () => {
  it('are laid thickest all through the village, and at every doorstep', () => {
    if (!world.village) throw new Error('no village');
    for (const tile of villageTiles(world.village, world)) expect(stones[tile]).toBe(most);
    for (const object of world.objects) {
      if (!OBJECT_REGISTRY[object.kind].door) continue;
      const { x, y } = getDoorFrontTile(object);
      expect(stones[toIndex(world, x, y)], object.kind).toBe(most);
    }
  });

  it('thin out a step at a time, to bare earth far from any house', () => {
    const step = Math.max(1 / settings.fadeTiles, 1 / settings.doorstepTiles) * settings.village;
    let bare = 0;
    for (let y = 0; y < world.height; y++) {
      for (let x = 1; x < world.width; x++) {
        const here = stones[toIndex(world, x, y)] ?? 0;
        const beside = stones[toIndex(world, x - 1, y)] ?? 0;
        expect(Math.abs(here - beside)).toBeLessThanOrEqual(step + 1e-6);
        if (here === 0) bare++;
      }
    }
    expect(bare).toBeGreaterThan(stones.length / 2);
  });

  it('are bare earth all over without a village or a door', () => {
    const wild = stoneLanes({ ...world, village: null, objects: [] }, settings);
    expect(wild.every((amount) => amount === 0)).toBe(true);
  });
});
