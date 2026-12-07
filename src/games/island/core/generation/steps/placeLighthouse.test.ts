import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { LIGHTHOUSE_FOOTPRINT, LIGHTHOUSE_RISES_TILES } from '../../world/lighthouse';
import { OBJECT_REGISTRY } from '../../world/objects';
import { isSeaTile, TileId } from '../../world/tiles';
import { getDoorFrontTile, NO_OBJECT, type World } from '../../world/world';
import { generateValidWorld } from '../testUtils';

const SEEDS = [1, 2, 3, 7, 12, 46, ISLAND_CONFIG.generation.authoringSeed];

/** Each island is generated once and shared by the tests (generating is the slow part). */
const worlds = new Map<number, World>();
function worldFor(seed: number): World {
  const world = worlds.get(seed) ?? generateValidWorld(seed);
  worlds.set(seed, world);
  return world;
}

function lighthouseOf(world: World): NonNullable<World['objects'][number]> {
  const lighthouses = world.objects.filter((o) => o.kind === 'lighthouse');
  expect(lighthouses).toHaveLength(1);
  const [lighthouse] = lighthouses;
  if (!lighthouse) throw new Error('no lighthouse');
  return lighthouse;
}

describe('the lighthouse', () => {
  it.each(SEEDS)('stands on the shore, its door within reach (seed %i)', (seed) => {
    const world = worldFor(seed);
    const lighthouse = lighthouseOf(world);
    const { width, height } = LIGHTHOUSE_FOOTPRINT;
    for (let y = lighthouse.y; y < lighthouse.y + height; y++) {
      for (let x = lighthouse.x; x < lighthouse.x + width; x++) {
        expect([TileId.Sand, TileId.Grass]).toContain(world.terrain[toIndex(world, x, y)]);
      }
    }
    if (!world.cabin) throw new Error('no cabin');
    const door = getDoorFrontTile(world.cabin);
    const reached = floodFill(
      world,
      [toIndex(world, door.x, door.y)],
      (i) => world.blocked[i] === 0,
    );
    const front = getDoorFrontTile(lighthouse);
    expect(reached[toIndex(world, front.x, front.y)]).toBe(1);
    // The sea is close by.
    let sea = 0;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const x = lighthouse.x + 1 + dx;
        const y = lighthouse.y + dy;
        if (x < 0 || y < 0 || x >= world.width || y >= world.height) sea++;
        else if (isSeaTile(world.terrain[toIndex(world, x, y)] ?? 0)) sea++;
      }
    }
    expect(sea).toBeGreaterThan(0);
  });

  it.each(SEEDS)('hides nothing standing behind its tower (seed %i)', (seed) => {
    const world = worldFor(seed);
    const lighthouse = lighthouseOf(world);
    for (let dy = 1; dy <= LIGHTHOUSE_RISES_TILES; dy++) {
      for (let dx = 0; dx < LIGHTHOUSE_FOOTPRINT.width; dx++) {
        const x = lighthouse.x + dx;
        const y = lighthouse.y - dy;
        if (y < 0) continue;
        const object = world.objects[world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT];
        if (object) expect(OBJECT_REGISTRY[object.kind].blocksMovement).toBe(false);
      }
    }
  });

  it('stands on the north point of the baked island, a trail to its door', () => {
    const world = worldFor(ISLAND_CONFIG.generation.authoringSeed);
    const lighthouse = lighthouseOf(world);
    expect({ x: lighthouse.x, y: lighthouse.y }).toEqual({ x: 42, y: 9 });
    const front = getDoorFrontTile(lighthouse);
    expect(world.terrain[toIndex(world, front.x, front.y)]).toBe(TileId.Path);
  });

  it('every island has one (validation also insists)', () => {
    for (let seed = 100; seed < 106; seed++) lighthouseOf(generateValidWorld(seed));
  });
});
