import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { getTileDefinition, TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, type WorldObject } from '../../world/world';
import { createInitialContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { clearsForGlade } from '../quietSpots';
import { generateValidWorld } from '../testUtils';
import { validateGeneration } from '../validate';
import { placeStargazing, LOOKOUT_MARGIN } from './placeStargazing';

const SEEDS = [46, 1, 2, 3, 7, 12, ISLAND_CONFIG.generation.authoringSeed];

describe('the lookout', () => {
  it.each(SEEDS)('on open grass, its steps within reach, a walkway round it (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const lookouts = world.objects.filter((o) => o.kind.startsWith('lookout_'));
    expect(lookouts).toHaveLength(1);
    const [lookout] = lookouts;
    const cabin = world.objects.find((o) => o.kind === 'cabin');
    if (!lookout || !cabin) throw new Error('no lookout');
    const door = getDoorFrontTile(cabin);
    const reached = floodFill(
      world,
      [toIndex(world, door.x, door.y)],
      (i) => world.blocked[i] === 0,
    );
    const foot = getDoorFrontTile(lookout);
    expect(reached[toIndex(world, foot.x, foot.y)]).toBe(1);
    const village = new Set(world.village ? villageTiles(world.village, world) : []);
    const { width, height } = OBJECT_REGISTRY.lookout_up.footprint;
    const margin = LOOKOUT_MARGIN;
    for (let y = lookout.y - margin.top; y < lookout.y + height + margin.bottom; y++) {
      for (let x = lookout.x - margin.left; x < lookout.x + width + margin.right; x++) {
        const i = toIndex(world, x, y);
        // (A worn path leads up to its steps.)
        expect([TileId.Grass, TileId.Path]).toContain(world.terrain[i]);
        expect(village.has(i)).toBe(false);
        const inside =
          x >= lookout.x && x < lookout.x + width && y >= lookout.y && y < lookout.y + height;
        if (inside) expect(world.terrain[i]).toBe(TileId.Grass);
        if (inside) expect(world.blocked[i]).toBe(1);
        else expect(reached[i], `${String(x)},${String(y)}`).toBe(1);
      }
    }
  });

  it.each(SEEDS)('its telescope points to where the sea is (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const lookout = world.objects.find((o) => o.kind.startsWith('lookout_'));
    if (!lookout) throw new Error('no lookout');
    const seaWithin = (dx0: number, dx1: number): number => {
      let sea = 0;
      for (let y = lookout.y - 4; y < lookout.y + 8; y++) {
        for (let x = lookout.x + dx0; x < lookout.x + dx1; x++) {
          if (x < 0 || y < 0 || x >= world.width || y >= world.height) sea++;
          else if (getTileDefinition(world.terrain[toIndex(world, x, y)] ?? 0).waterBody === 'sea')
            sea++;
        }
      }
      return sea;
    };
    const left = seaWithin(-8, 0);
    const right = seaWithin(5, 13);
    if (lookout.kind === 'lookout_left') expect(left).toBeGreaterThanOrEqual(right);
    if (lookout.kind === 'lookout_right') expect(right).toBeGreaterThanOrEqual(left);
  });

  it.each(SEEDS)('moves nothing: only nature makes way (seed %i)', (seed) => {
    const result = generateWorld(seed, ISLAND_CONFIG);
    if (!result.ok) throw new Error('no island');
    const before = GENERATION_STEPS.slice(0, GENERATION_STEPS.indexOf(placeStargazing)).reduce(
      (c, step) => step(c),
      createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG),
    );
    const after = placeStargazing(before);
    const key = (o: WorldObject): string => `${o.kind}@${String(o.x)},${String(o.y)}`;
    const keysBefore = new Set(before.objects.map(key));
    const keysAfter = new Set(after.objects.map(key));
    const added = after.objects.filter((o) => !keysBefore.has(key(o)));
    expect(added).toHaveLength(1);
    expect(added[0]?.kind.startsWith('lookout_')).toBe(true);
    for (const o of before.objects.filter((b) => !keysAfter.has(key(b)))) {
      expect(clearsForGlade(o), key(o)).toBe(true);
    }
    expect(after.terrain).toEqual(before.terrain);
  });

  it('is required: an island without one does not pass validation', () => {
    const steps = GENERATION_STEPS.filter((step) => step !== placeStargazing);
    const without = steps.reduce((c, step) => step(c), createInitialContext(46, ISLAND_CONFIG));
    expect(validateGeneration(without).map((i) => i.code)).toContain('stargazing-missing');
  });
});
