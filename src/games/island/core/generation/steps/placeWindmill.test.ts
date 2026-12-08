import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { WINDMILL_FOOTPRINT } from '../../world/windmill';
import { getDoorFrontTile, NO_OBJECT, type World, type WorldObject } from '../../world/world';
import { createInitialContext } from '../context';
import { GENERATION_STEPS } from '../pipeline';
import { isBrookPart } from '../quietSpots';
import { generateValidWorld, validContext } from '../testUtils';
import { FARMYARD_KINDS, placeWindmill, WINDMILL_MARGIN } from './placeWindmill';

const SEEDS = [1, 2, 3, 7, 12, 46, ISLAND_CONFIG.generation.authoringSeed];
/** Most windmills stand this close to the farmyard (tiles between); a hemmed-in farm, further. */
const NEAR_FARM_TILES = 6;

/** Each island is generated once and shared by the tests (generating is the slow part). */
const worlds = new Map<number, World>();
function worldFor(seed: number): World {
  const world = worlds.get(seed) ?? generateValidWorld(seed);
  worlds.set(seed, world);
  return world;
}

function only(world: World, kind: string): WorldObject {
  const found = world.objects.filter((o) => o.kind === kind);
  expect(found).toHaveLength(1);
  const [object] = found;
  if (!object) throw new Error(`no ${kind}`);
  return object;
}

/** Tiles between two objects' footprints (0: touching). */
function gapBetween(a: WorldObject, b: WorldObject): number {
  const fa = OBJECT_REGISTRY[a.kind].footprint;
  const fb = OBJECT_REGISTRY[b.kind].footprint;
  const dx = Math.max(0, b.x - (a.x + fa.width), a.x - (b.x + fb.width));
  const dy = Math.max(0, b.y - (a.y + fa.height), a.y - (b.y + fb.height));
  return Math.max(dx, dy);
}

describe('the windmill', () => {
  it.each(SEEDS)('stands on grass by the farm, its door within reach (seed %i)', (seed) => {
    const world = worldFor(seed);
    const windmill = only(world, 'windmill');
    for (let dy = 0; dy < WINDMILL_FOOTPRINT.height; dy++) {
      for (let dx = 0; dx < WINDMILL_FOOTPRINT.width; dx++) {
        expect(world.terrain[toIndex(world, windmill.x + dx, windmill.y + dy)]).toBe(TileId.Grass);
      }
    }
    if (!world.cabin) throw new Error('no cabin');
    const door = getDoorFrontTile(world.cabin);
    const reached = floodFill(
      world,
      [toIndex(world, door.x, door.y)],
      (i) => world.blocked[i] === 0,
    );
    const front = getDoorFrontTile(windmill);
    expect(reached[toIndex(world, front.x, front.y)]).toBe(1);
  });

  it('mostly stands close to the farmyard', () => {
    const near = SEEDS.filter((seed) => {
      const world = worldFor(seed);
      const windmill = only(world, 'windmill');
      const yard = world.objects.filter((o) => FARMYARD_KINDS.includes(o.kind));
      return Math.min(...yard.map((o) => gapBetween(windmill, o))) <= NEAR_FARM_TILES;
    });
    expect(near.length).toBeGreaterThanOrEqual(SEEDS.length - 1);
  });

  it.each(SEEDS)('keeps its walkway clear of anything solid (seed %i)', (seed) => {
    const world = worldFor(seed);
    const windmill = only(world, 'windmill');
    const m = WINDMILL_MARGIN;
    for (let y = windmill.y - m.top; y < windmill.y + WINDMILL_FOOTPRINT.height + m.bottom; y++) {
      for (let x = windmill.x - m.left; x < windmill.x + WINDMILL_FOOTPRINT.width + m.right; x++) {
        const object = world.objects[world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT];
        if (!object || object === windmill) continue;
        expect(OBJECT_REGISTRY[object.kind].blocksMovement).toBe(false);
      }
    }
  });

  it('leaves the brook, its spring and footbridge alone, and needs a farm', () => {
    // (The baked island has a brook.)
    const seed = validContext(ISLAND_CONFIG.generation.authoringSeed).seed;
    const steps = GENERATION_STEPS.slice(0, GENERATION_STEPS.indexOf(placeWindmill));
    const before = steps.reduce((c, step) => step(c), createInitialContext(seed, ISLAND_CONFIG));
    const after = placeWindmill(before);
    expect(after.objects.filter((o) => o.kind === 'windmill')).toHaveLength(1);
    const brook = (objects: readonly WorldObject[]): string[] =>
      objects.filter(isBrookPart).map((o) => `${o.kind}@${String(o.x)},${String(o.y)}`);
    expect(brook(before.objects).length).toBeGreaterThan(0);
    expect(brook(after.objects)).toEqual(brook(before.objects));
    const farmless = { ...before, objects: before.objects.filter((o) => o.kind !== 'farmhouse') };
    expect(placeWindmill(farmless)).toBe(farmless);
  });
});
