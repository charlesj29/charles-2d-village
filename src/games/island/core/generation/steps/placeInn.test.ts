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
import { placeInn, INN_MARGIN, INN_YARD } from './placeInn';

const SEEDS = [1, 3, 4, 7, ISLAND_CONFIG.generation.authoringSeed];
/** No room for it near the village on these: no inn. */
const WITHOUT = [2, 12, 14];

function contextBefore(seed: number): GenerationContext {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let context = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const step of GENERATION_STEPS) {
    if (step === placeInn) break;
    context = step(context);
  }
  return context;
}

/** How far (8-way steps) the inn is from the village. */
function fromVillage(world: World, house: WorldObject): number {
  if (!world.village) return Infinity;
  const { width, height } = OBJECT_REGISTRY.inn.footprint;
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

describe('the inn', () => {
  it.each(SEEDS)(
    'by the village, its bench and barrel out front, a walkway round it (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const houses = world.objects.filter((o) => o.kind === 'inn');
      expect(houses).toHaveLength(1);
      const [house] = houses;
      const cabin = world.objects.find((o) => o.kind === 'cabin');
      if (!house || !cabin) throw new Error('no inn');
      expect(fromVillage(world, house)).toBeLessThanOrEqual(ISLAND_CONFIG.village.innReachTiles);
      const start = getDoorFrontTile(cabin);
      const reached = floodFill(
        world,
        [toIndex(world, start.x, start.y)],
        (i) => world.blocked[i] === 0,
      );
      const door = getDoorFrontTile(house);
      expect(reached[toIndex(world, door.x, door.y)]).toBe(1);
      // The bench and the barrel in their places, on grass.
      for (const item of INN_YARD) {
        const x = house.x + item.x;
        const y = house.y + item.y;
        expect(
          world.objects.some((o) => o.kind === item.kind && o.x === x && o.y === y),
          `${item.kind} ${String(x)},${String(y)}`,
        ).toBe(true);
        expect(world.terrain[toIndex(world, x, y)]).toBe(TileId.Grass);
      }
      // The rest of the walkway is open, and reached from the cottage.
      const { width, height } = OBJECT_REGISTRY.inn.footprint;
      const m = INN_MARGIN;
      const yard = new Set(
        INN_YARD.flatMap((t) =>
          Array.from(
            { length: OBJECT_REGISTRY[t.kind].footprint.width },
            (_, i) => `${String(t.x + i)},${String(t.y)}`,
          ),
        ),
      );
      for (let y = house.y - m.top; y < house.y + height + m.bottom; y++) {
        for (let x = house.x - m.left; x < house.x + width + m.right; x++) {
          const inside =
            x >= house.x && x < house.x + width && y >= house.y && y < house.y + height;
          if (inside || yard.has(`${String(x - house.x)},${String(y - house.y)}`)) continue;
          if (isGardenThing(world, x, y)) continue; // (its garden came later)
          expect(reached[toIndex(world, x, y)], `${String(x)},${String(y)}`).toBe(1);
        }
      }
    },
  );

  it.each(SEEDS)('moves nothing built: only nature makes way for it (seed %i)', (seed) => {
    const before = contextBefore(seed);
    const after = placeInn(before);
    const key = (o: WorldObject): string => `${o.kind} ${String(o.x)},${String(o.y)}`;
    const kept = new Set(after.objects.map(key));
    for (const o of before.objects) {
      if (!kept.has(key(o))) expect(clearsForGlade(o) || makesWay(o), o.kind).toBe(true);
    }
    expect(after.terrain).toEqual(before.terrain);
  });

  it.each(WITHOUT)('is left out when there is no room near the village (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    expect(world.objects.some((o) => o.kind.startsWith('inn'))).toBe(false);
  });

  it('stands on the home island', () => {
    expect(loadBakedIsland().objects.some((o) => o.kind === 'inn')).toBe(true);
  });
});
