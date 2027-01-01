import { describe, expect, it } from 'vitest';
import { floodFill, toIndex, type TilePoint } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { loadBakedIsland } from '../../world/bakedIsland';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, NO_OBJECT, type World, type WorldObject } from '../../world/world';
import { runGenerationPipeline } from '../pipeline';
import { generateValidWorld } from '../testUtils';
import { GARDEN_KINDS } from './dressGardens';

const HOME = ISLAND_CONFIG.generation.authoringSeed;
const SEEDS = [HOME, 1, 2, 7, 13];
/** No farm is this near: no orchard. */
const WITHOUT = { ...ISLAND_CONFIG, orchard: { ...ISLAND_CONFIG.orchard, farmReachTiles: -1 } };

const treesOf = (objects: readonly WorldObject[]): WorldObject[] =>
  objects.filter((o) => o.kind === 'tree_apple');
const hivesOf = (objects: readonly WorldObject[]): WorldObject[] =>
  objects.filter((o) => o.kind === 'beehive');

describe('the orchard', () => {
  it.each(SEEDS)(
    'stands on grass by the farm, hiding no path, home or doorstep (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const trees = treesOf(world.objects);
      const hives = hivesOf(world.objects);
      expect(trees.length).toBeGreaterThanOrEqual(3);
      expect(hives.length).toBeGreaterThanOrEqual(2);
      const at = (x: number, y: number): number => toIndex(world, x, y);
      const village = new Set(world.village ? villageTiles(world.village, world) : []);
      const doorsteps = new Set(
        world.objects
          .filter((o) => OBJECT_REGISTRY[o.kind].door)
          .map((o) => getDoorFrontTile(o))
          .map(({ x, y }) => at(x, y)),
      );
      const open = ({ x, y }: TilePoint): void => {
        expect(world.terrain[at(x, y)]).toBe(TileId.Grass);
        expect(village.has(at(x, y))).toBe(false);
        expect(doorsteps.has(at(x, y))).toBe(false);
      };
      for (const { x, y } of trees) {
        // Under its crown (two rows up, one either side): nothing but grass and flowers.
        for (let dy = -2; dy <= 0; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            open({ x: x + dx, y: y + dy });
            const object = world.objects[world.occupancy[at(x + dx, y + dy)] ?? NO_OBJECT];
            if (!object || (dx === 0 && dy === 0)) continue;
            expect(['flower', 'grass', 'ground']).toContain(OBJECT_REGISTRY[object.kind].category);
          }
        }
      }
      hives.forEach(open);
    },
  );

  it.each(SEEDS)(
    'you can walk up to every tree and hive, and nothing else moved (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const before = runGenerationPipeline(world.generationSeed, WITHOUT);
      expect(treesOf(before.objects)).toHaveLength(0);
      const { cabin } = world;
      if (!cabin) throw new Error('no cottage');
      const reach = (w: Pick<World, 'width' | 'height' | 'blocked'>): Uint8Array => {
        const door = getDoorFrontTile(cabin);
        return floodFill(w, [toIndex(w, door.x, door.y)], (i) => w.blocked[i] === 0);
      };
      const now = reach(world);
      for (const o of [...treesOf(world.objects), ...hivesOf(world.objects)]) {
        expect(now[toIndex(world, o.x, o.y + 1)]).toBe(1);
      }
      // Only wild growth made way (the gardens, which come later, lie a little differently).
      const kept = (objects: readonly WorldObject[]): string[] =>
        objects
          .filter((o) =>
            ['building', 'structure', 'water'].includes(OBJECT_REGISTRY[o.kind].category),
          )
          .filter((o) => o.kind !== 'beehive' && !GARDEN_KINDS.has(o.kind))
          .map((o) => `${o.kind} ${String(o.x)},${String(o.y)}`);
      expect(kept(world.objects)).toEqual(kept(before.objects));
    },
  );

  it('is left out where the farm is hemmed in', () => {
    expect(treesOf(generateValidWorld(5).objects)).toHaveLength(0);
  });

  it('stands on the home island', () => {
    const { objects } = loadBakedIsland();
    expect(treesOf(objects)).toHaveLength(5);
    expect(hivesOf(objects)).toHaveLength(3);
  });
});
