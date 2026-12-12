import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { routinePlaces, roamTiles } from '../../systems/routine';
import { OBJECT_REGISTRY } from '../../world/objects';
import { squareShape, squareTiles, villageSquare } from '../../world/square';
import { TileId } from '../../world/tiles';
import { villageHouses } from '../../world/village';
import { getDoorFrontTile, type World, type WorldObject } from '../../world/world';
import { generateValidWorld } from '../testUtils';

const SEEDS = [ISLAND_CONFIG.generation.authoringSeed, 46, 2, 10, 11];
/** The bare plaza there was before: three tiles by three. */
const OLD_PLAZA = 9;

const roundSquare = (world: World): WorldObject[] =>
  world.objects.filter((o) => o.kind === 'flower_bed' || o.kind === 'big_pot');

describe('the village square', () => {
  it.each(SEEDS)('is a wide, joined-up paving round the well (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const square = villageSquare(world.objects);
    if (!square) throw new Error('no square');
    const paved = squareTiles(world);
    expect(paved.size).toBeGreaterThan(OLD_PLAZA * 2);
    expect(paved.size).toBeLessThanOrEqual(squareShape(square).length);
    const middle = toIndex(world, square.middle.x, square.middle.y);
    const joined = floodFill(world, [middle], (i) => paved.has(i));
    for (const i of paved) expect(joined[i]).toBe(1);
  });

  it.each(SEEDS)('has flowers round it that stand in nobody’s way (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const flowers = roundSquare(world);
    const { squareBeds, squarePots } = ISLAND_CONFIG.village;
    expect(flowers.length).toBeGreaterThan(0);
    expect(flowers.filter((o) => o.kind === 'flower_bed').length).toBeLessThanOrEqual(squareBeds);
    expect(flowers.filter((o) => o.kind === 'big_pot').length).toBeLessThanOrEqual(squarePots);
    const paved = squareTiles(world);
    const own = new Set(
      flowers.flatMap((o) =>
        Array.from({ length: OBJECT_REGISTRY[o.kind].footprint.width }, (_, i) =>
          toIndex(world, o.x + i, o.y),
        ),
      ),
    );
    // Never on a path that only passes by.
    for (const i of own) {
      if (world.terrain[i] === TileId.Path) expect(paved.has(i)).toBe(true);
    }
    const places = routinePlaces(world, roamTiles(world));
    const goals = [
      places.stall?.tile,
      places.well?.tile,
      places.market?.counter.goal,
      ...(places.market?.line ?? []).map((e) => e.goal),
      ...villageHouses(world).map((house) => getDoorFrontTile(house)),
    ];
    for (const goal of goals) {
      if (!goal) continue;
      const i = toIndex(world, goal.x, goal.y);
      expect(own.has(i)).toBe(false);
      expect(world.blocked[i]).toBe(0);
    }
  });

  it('keeps the festival: a dance floor, and poles to hang the lanterns from', () => {
    const world = generateValidWorld(SEEDS[0] ?? 0);
    const { festival } = routinePlaces(world, roamTiles(world));
    expect(festival.floor.length).toBeGreaterThanOrEqual(4);
    expect(festival.poles.length).toBeGreaterThanOrEqual(1);
  });

  it('follows from the well and the lights; without them there is none', () => {
    const world = generateValidWorld(SEEDS[0] ?? 0);
    const without = world.objects.filter((o) => o.kind !== 'string_lights');
    expect(villageSquare(without)).toBeNull();
    expect(squareTiles({ ...world, objects: without }).size).toBe(0);
  });
});
