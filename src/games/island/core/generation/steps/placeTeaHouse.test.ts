import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, type World, type WorldObject } from '../../world/world';
import { loadBakedIsland } from '../../world/bakedIsland';
import { createInitialContext, type GenerationContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { clearsForGlade, makesWay } from '../quietSpots';
import { generateValidWorld, isGardenThing } from '../testUtils';
import { placeTeaHouse, TEA_HOUSE_MARGIN, TEA_HOUSE_TERRACE } from './placeTeaHouse';

const SEEDS = [46, 1, 2, 3, 7, ISLAND_CONFIG.generation.authoringSeed];
/** No room for it near the village on these: no tea house (tea on a doorstep instead). */
const WITHOUT = [12, 29];

function contextBefore(seed: number): GenerationContext {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let context = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const step of GENERATION_STEPS) {
    if (step === placeTeaHouse) break;
    context = step(context);
  }
  return context;
}

/** How far (8-way steps) the tea house is from the village. */
function fromVillage(world: World, house: WorldObject): number {
  if (!world.village) return Infinity;
  const { width, height } = OBJECT_REGISTRY.tea_house.footprint;
  let nearest = Infinity;
  for (const i of villageTiles(world.village, world)) {
    const x = i % world.width;
    const y = Math.floor(i / world.width);
    const dx = Math.max(0, house.x - x, x - (house.x + width - 1));
    const dy = Math.max(0, house.y - y, y - (house.y + height - 1));
    nearest = Math.min(nearest, Math.max(dx, dy));
  }
  return nearest;
}

describe('the tea house', () => {
  it.each(SEEDS)('by the village, its terrace out front, a walkway round it (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const houses = world.objects.filter((o) => o.kind === 'tea_house');
    expect(houses).toHaveLength(1);
    const [house] = houses;
    const cabin = world.objects.find((o) => o.kind === 'cabin');
    if (!house || !cabin) throw new Error('no tea house');
    expect(fromVillage(world, house)).toBeLessThanOrEqual(ISLAND_CONFIG.village.teaHouseReachTiles);
    const start = getDoorFrontTile(cabin);
    const reached = floodFill(
      world,
      [toIndex(world, start.x, start.y)],
      (i) => world.blocked[i] === 0,
    );
    const door = getDoorFrontTile(house);
    expect(reached[toIndex(world, door.x, door.y)]).toBe(1);
    // Every table and stool in its place, on grass.
    for (const item of TEA_HOUSE_TERRACE) {
      const x = house.x + item.x;
      const y = house.y + item.y;
      expect(
        world.objects.some((o) => o.kind === item.kind && o.x === x && o.y === y),
        `${item.kind} ${String(x)},${String(y)}`,
      ).toBe(true);
      expect(world.terrain[toIndex(world, x, y)]).toBe(TileId.Grass);
    }
    // The rest of the walkway is open, and reached from the cottage.
    const { width, height } = OBJECT_REGISTRY.tea_house.footprint;
    const m = TEA_HOUSE_MARGIN;
    const terrace = new Set(TEA_HOUSE_TERRACE.map((t) => `${String(t.x)},${String(t.y)}`));
    for (let y = house.y - m.top; y < house.y + height + m.bottom; y++) {
      for (let x = house.x - m.left; x < house.x + width + m.right; x++) {
        const inside = x >= house.x && x < house.x + width && y >= house.y && y < house.y + height;
        if (inside || terrace.has(`${String(x - house.x)},${String(y - house.y)}`)) continue;
        if (isGardenThing(world, x, y)) continue; // (its garden came later)
        expect(reached[toIndex(world, x, y)], `${String(x)},${String(y)}`).toBe(1);
      }
    }
  });

  it.each(SEEDS)('moves nothing built: only nature makes way for it (seed %i)', (seed) => {
    const before = contextBefore(seed);
    const after = placeTeaHouse(before);
    const key = (o: WorldObject): string => `${o.kind} ${String(o.x)},${String(o.y)}`;
    const kept = new Set(after.objects.map(key));
    for (const o of before.objects) {
      if (!kept.has(key(o))) expect(clearsForGlade(o) || makesWay(o), o.kind).toBe(true);
    }
    expect(after.terrain).toEqual(before.terrain);
  });

  it.each(WITHOUT)('is left out when there is no room near the village (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    expect(world.objects.some((o) => o.kind.startsWith('tea_'))).toBe(false);
  });

  it('stands on the home island', () => {
    expect(loadBakedIsland().objects.some((o) => o.kind === 'tea_house')).toBe(true);
  });
});
