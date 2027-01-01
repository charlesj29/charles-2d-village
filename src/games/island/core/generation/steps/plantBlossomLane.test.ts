import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type World, type WorldObject } from '../../world/world';
import { runGenerationPipeline } from '../pipeline';
import { generateValidWorld, validContext } from '../testUtils';
import { GARDEN_KINDS } from './dressGardens';
import { INN_YARD } from './placeInn';

const HOME = ISLAND_CONFIG.generation.authoringSeed;
const SEEDS = [HOME, 1, 6, 8, 19];
const { laneLeastTrees, laneMostTrees } = ISLAND_CONFIG.village;
const WITHOUT = {
  ...ISLAND_CONFIG,
  village: { ...ISLAND_CONFIG.village, laneMostTrees: 0 },
};

const laneOf = (objects: readonly WorldObject[]): WorldObject[] =>
  objects.filter((o) => o.kind === 'tree_blossom');

/** Without the inn and what stands in its yard: it comes later, wherever the lane left room. */
function withoutInn(objects: readonly WorldObject[]): WorldObject[] {
  const inn = objects.find((o) => o.kind === 'inn');
  if (!inn) return [...objects];
  const yard = INN_YARD.map(({ kind, x, y }) => ({ kind, x: inn.x + x, y: inn.y + y }));
  return objects.filter(
    (o) => o !== inn && !yard.some((p) => p.kind === o.kind && p.x === o.x && p.y === o.y),
  );
}

describe('the blossom lane', () => {
  it.each(SEEDS)('lines the way with trees that hide neither path nor place (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const trees = laneOf(world.objects);
    expect(trees.length).toBeGreaterThanOrEqual(laneLeastTrees);
    expect(trees.length).toBeLessThanOrEqual(laneMostTrees);
    const at = (x: number, y: number): number => toIndex(world, x, y);
    for (const { x, y } of trees) {
      expect(world.terrain[at(x, y)]).toBe(TileId.Grass);
      // Under its crown (two rows up, one either side): no path, and nothing anyone built.
      for (let dy = -2; dy <= 0; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          expect(world.terrain[at(x + dx, y + dy)]).not.toBe(TileId.Path);
          const id = world.occupancy[at(x + dx, y + dy)] ?? NO_OBJECT;
          const object = world.objects[id];
          if (!object || (dx === 0 && dy === 0)) continue;
          const { category } = OBJECT_REGISTRY[object.kind];
          expect(['flower', 'grass', 'ground'], object.kind).toContain(category);
        }
      }
    }
  });

  it.each(SEEDS)('cuts nothing off (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const before = runGenerationPipeline(world.generationSeed, WITHOUT);
    const { cabin } = world;
    if (!cabin) throw new Error('no cottage');
    const reach = (w: Pick<World, 'width' | 'height' | 'blocked'>): Uint8Array => {
      const door = getDoorFrontTile(cabin);
      return floodFill(w, [toIndex(w, door.x, door.y)], (i) => w.blocked[i] === 0);
    };
    const now = reach(world);
    // Everything people built stands where it did without the lane (the gardens come later too).
    const built = (objects: readonly WorldObject[]): string[] =>
      withoutInn(objects)
        .filter((o) => !GARDEN_KINDS.has(o.kind))
        .filter((o) => ['building', 'structure', 'prop'].includes(OBJECT_REGISTRY[o.kind].category))
        .map((o) => `${o.kind} ${String(o.x)},${String(o.y)}`);
    expect(built(world.objects)).toEqual(built(before.objects));
    expect(laneOf(before.objects)).toHaveLength(0);
    for (const o of laneOf(world.objects)) {
      const beside = [
        [0, 1],
        [1, 0],
        [-1, 0],
      ].some(([dx = 0, dy = 0]) => now[toIndex(world, o.x + dx, o.y + dy)] === 1);
      expect(beside).toBe(true);
    }
  });

  it('is left out where only a few trees would fit', () => {
    const trees = (seed: number): number => laneOf(validContext(seed).objects).length;
    for (const seed of [2, 3, 4]) expect(trees(seed)).toBe(0);
  });
});
