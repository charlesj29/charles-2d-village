import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, type WorldObject } from '../../world/world';
import { createInitialContext, type GenerationContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { clearsForGlade, makesWay } from '../quietSpots';
import { generateValidWorld } from '../testUtils';
import { validateGeneration } from '../validate';
import { placeCampfireStump } from './placeCampfireStump';
import { placeWoodcutter, WOODCUTTER_MARGIN, WOODCUTTER_YARD } from './placeWoodcutter';

const SEEDS = [46, 1, 2, 3, 7, 12, ISLAND_CONFIG.generation.authoringSeed];

function contextBefore(seed: number, step: (typeof GENERATION_STEPS)[number]): GenerationContext {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let context = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const s of GENERATION_STEPS) {
    if (s === step) break;
    context = s(context);
  }
  return context;
}

const treesNear = (objects: readonly WorldObject[], at: WorldObject, reach: number): number =>
  objects.filter(
    (o) =>
      o.kind.startsWith('tree_') && Math.abs(o.x - at.x) <= reach && Math.abs(o.y - at.y) <= reach,
  ).length;

describe("the lumberjack's cabin", () => {
  it.each(SEEDS)('by a forest, with his yard and a walkway round it (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const cabins = world.objects.filter((o) => o.kind === 'woodcutter_cabin');
    expect(cabins).toHaveLength(1);
    const [cabin] = cabins;
    const home = world.objects.find((o) => o.kind === 'cabin');
    if (!cabin || !home) throw new Error('no cabin');
    const start = getDoorFrontTile(home);
    const reached = floodFill(
      world,
      [toIndex(world, start.x, start.y)],
      (i) => world.blocked[i] === 0,
    );
    const door = getDoorFrontTile(cabin);
    expect(reached[toIndex(world, door.x, door.y)]).toBe(1);
    for (const item of WOODCUTTER_YARD) {
      expect(
        world.objects.some(
          (o) => o.kind === item.kind && o.x === cabin.x + item.x && o.y === cabin.y + item.y,
        ),
      ).toBe(true);
    }
    const yard = new Set(
      WOODCUTTER_YARD.map((item) => toIndex(world, cabin.x + item.x, cabin.y + item.y)),
    );
    const village = new Set(world.village ? villageTiles(world.village, world) : []);
    const { width, height } = OBJECT_REGISTRY.woodcutter_cabin.footprint;
    const m = WOODCUTTER_MARGIN;
    for (let y = cabin.y - m.top; y < cabin.y + height + m.bottom; y++) {
      for (let x = cabin.x - m.left; x < cabin.x + width + m.right; x++) {
        const i = toIndex(world, x, y);
        const inside = x >= cabin.x && x < cabin.x + width && y >= cabin.y && y < cabin.y + height;
        if (inside) {
          expect(world.terrain[i]).toBe(TileId.Grass);
          expect(village.has(i)).toBe(false);
        } else if (!yard.has(i)) expect(reached[i], `${String(x)},${String(y)}`).toBe(1);
      }
    }
    // A forest round it.
    expect(treesNear(world.objects, cabin, 9)).toBeGreaterThanOrEqual(6);
  });

  it.each(SEEDS)('moves nothing built: only nature makes way for it (seed %i)', (seed) => {
    const before = contextBefore(seed, placeWoodcutter);
    const after = placeWoodcutter(before);
    const key = (o: WorldObject): string => `${o.kind} ${String(o.x)},${String(o.y)}`;
    const kept = new Set(after.objects.map(key));
    for (const o of before.objects) {
      if (!kept.has(key(o))) expect(clearsForGlade(o) || makesWay(o), o.kind).toBe(true);
    }
    expect(after.terrain).toEqual(before.terrain);
  });

  it('is required: an island without it fails validation', () => {
    const after = placeWoodcutter(contextBefore(46, placeWoodcutter));
    const without = {
      ...after,
      objects: after.objects.filter((o) => o.kind !== 'woodcutter_cabin'),
    };
    expect(validateGeneration(without).map((i) => i.code)).toContain('woodcutter-missing');
  });
});

describe("the lumberjack's stump at the campfire", () => {
  it.each(SEEDS)(
    'stands in the walkway round the fire, facing it, with room in front (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const fire = world.objects.find((o) => o.kind === 'campfire');
      // (His is the first; the others' come after it: see addCampfireSeats.test.ts.)
      const stump = world.objects.find((o) => o.kind.startsWith('stump_seat_'));
      if (!fire || !stump) throw new Error('no stump');
      expect(Math.abs(stump.x - fire.x)).toBeLessThanOrEqual(3);
      expect(Math.abs(stump.y - fire.y)).toBeLessThanOrEqual(3);
      expect(world.blocked[toIndex(world, stump.x, stump.y + 1)]).toBe(0);
    },
  );

  it('moves nothing else, and is required', () => {
    const before = contextBefore(46, placeCampfireStump);
    const after = placeCampfireStump(before);
    expect(after.objects.length).toBeLessThanOrEqual(before.objects.length + 1);
    const without = {
      ...after,
      objects: after.objects.filter((o) => !o.kind.startsWith('stump_seat_')),
    };
    expect(validateGeneration(without).map((i) => i.code)).toContain('campfire-stump-missing');
  });
});
