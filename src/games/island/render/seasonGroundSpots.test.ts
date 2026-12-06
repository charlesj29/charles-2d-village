import { describe, expect, it } from 'vitest';
import { createIslandAtlas } from '../assets/islandSprites';
import { CRACK_HEIGHT, FALLEN_LEVELS, leavesKey, petalsKey } from '../assets/paintSeasonGround';
import { autumnLeafTone, isBlossomTree } from '../assets/seasonColours';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { getTileDefinition, TileId } from '../core/world/tiles';
import { objectSpriteKey } from './objectSpriteKeys';
import { fallenLevel, placeSeasonGround } from './seasonGroundSpots';
import { SEASON_GROUND_Z, SHADOW_Z, worldYFromMapPx } from './worldSpace';

const world = loadBakedIsland();
const atlas = createIslandAtlas();
const TILE = 16;
const keyFor = (object: (typeof world.objects)[number]): string =>
  objectSpriteKey(world, object, atlas);
const ground = placeSeasonGround(world, TILE, keyFor);
const tileAt = (x: number, y: number): number => world.terrain[y * world.width + x] ?? 0;

describe('what the seasons leave on the ground', () => {
  it('cracks only in frozen shallows, clear of the shore’s edge (7 px into a tile)', () => {
    const all = [...ground.cracks.values()].flat();
    expect(all.length).toBeGreaterThan(5);
    const lake = (x: number, y: number): boolean =>
      tileAt(x, y) === TileId.LakeShallow || tileAt(x, y) === TileId.LakeWater;
    for (const crack of all) {
      const x = Math.floor(crack.x / TILE);
      const top = -crack.y - CRACK_HEIGHT / 2;
      const y = Math.floor(top / TILE);
      expect(tileAt(x, y)).toBe(TileId.LakeShallow);
      expect(lake(x - 1, y) && lake(x + 1, y)).toBe(true);
      // Whole pixels, and inside its tile clear of a shore above or below.
      expect(Number.isInteger(top)).toBe(true);
      const inTile = top - y * TILE;
      if (!lake(x, y - 1)) expect(inTile).toBeGreaterThanOrEqual(7);
      if (!lake(x, y + 1)) expect(inTile + CRACK_HEIGHT).toBeLessThanOrEqual(TILE - 7);
    }
  });

  it('petals under the blossom trees, leaves in each tree’s own autumn colour, all on dry land', () => {
    const trees = world.objects.filter((o) => OBJECT_REGISTRY[o.kind].category === 'tree');
    let petals = 0;
    let leaves = 0;
    for (const tree of trees) {
      const key = keyFor(tree);
      const { footprint } = OBJECT_REGISTRY[tree.kind];
      const footY = worldYFromMapPx((tree.y + footprint.height) * TILE - 1);
      const near = (list: readonly { x: number; y: number }[] | undefined): boolean =>
        (list ?? []).some(
          (p) => p.y === footY && Math.abs(p.x - (tree.x + footprint.width / 2) * TILE) <= 2,
        );
      const hasPetals = near(ground.petals.get(petalsKey(1)));
      const tone = autumnLeafTone(key);
      const hasLeaves = tone !== null && near(ground.leaves.get(leavesKey(tone, 1)));
      if (hasPetals) petals++;
      if (hasLeaves) leaves++;
      if (hasPetals) expect(isBlossomTree(key), key).toBe(true);
      if (!tone) expect(hasLeaves).toBe(false);
      if (hasPetals || hasLeaves) {
        const row = tree.y + footprint.height - 1;
        const column = tree.x + Math.floor(footprint.width / 2);
        for (const y of [row, row + 1]) {
          for (let x = column - 1; x <= column + 1; x++) {
            expect(getTileDefinition(tileAt(x, y)).waterBody).toBeNull();
          }
        }
      }
    }
    expect(petals).toBeGreaterThan(5);
    expect(leaves).toBeGreaterThan(petals);
  });

  it('every amount in the same places, on the ground under the shadows', () => {
    const counts = Array.from(
      { length: FALLEN_LEVELS },
      (_, i) => ground.petals.get(petalsKey(i + 1))?.length,
    );
    expect(new Set(counts).size).toBe(1);
    for (const list of [...ground.petals.values(), ...ground.cracks.values()]) {
      for (const p of list) expect(p.z).toBe(SEASON_GROUND_Z);
    }
    expect(SEASON_GROUND_Z).toBeLessThan(SHADOW_Z);
  });

  it('more falls as the season deepens', () => {
    expect([0, 0.19, 0.2, 0.5, 0.79, 0.8, 1].map(fallenLevel)).toEqual([0, 0, 1, 2, 2, 3, 3]);
  });

  it('the same every time', () => {
    const again = placeSeasonGround(world, TILE, keyFor);
    expect([...again.cracks]).toEqual([...ground.cracks]);
    expect([...again.leaves]).toEqual([...ground.leaves]);
  });
});
