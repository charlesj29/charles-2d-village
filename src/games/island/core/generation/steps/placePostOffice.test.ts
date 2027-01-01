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
import { generateValidWorld, isGardenThing } from '../testUtils';
import { validateGeneration } from '../validate';
import { placePostOffice, POST_OFFICE_MARGIN } from './placePostOffice';

const SEEDS = [46, 1, 2, 3, 7, 12, ISLAND_CONFIG.generation.authoringSeed];

function contextBefore(seed: number): GenerationContext {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let context = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const step of GENERATION_STEPS) {
    if (step === placePostOffice) break;
    context = step(context);
  }
  return context;
}

describe('the post office', () => {
  it.each(SEEDS)('on open grass by the village, with a walkway round it (seed %i)', (seed) => {
    const world = generateValidWorld(seed);
    const offices = world.objects.filter((o) => o.kind === 'post_office');
    expect(offices).toHaveLength(1);
    const [office] = offices;
    const cabin = world.objects.find((o) => o.kind === 'cabin');
    if (!office || !cabin) throw new Error('no post office');
    const start = getDoorFrontTile(cabin);
    const reached = floodFill(
      world,
      [toIndex(world, start.x, start.y)],
      (i) => world.blocked[i] === 0,
    );
    const door = getDoorFrontTile(office);
    expect(reached[toIndex(world, door.x, door.y)]).toBe(1);
    const village = new Set(world.village ? villageTiles(world.village, world) : []);
    const { width, height } = OBJECT_REGISTRY.post_office.footprint;
    const margin = POST_OFFICE_MARGIN;
    for (let y = office.y - margin.top; y < office.y + height + margin.bottom; y++) {
      for (let x = office.x - margin.left; x < office.x + width + margin.right; x++) {
        const i = toIndex(world, x, y);
        const inside =
          x >= office.x && x < office.x + width && y >= office.y && y < office.y + height;
        if (inside) {
          expect(world.blocked[i]).toBe(1);
          expect(world.terrain[i]).toBe(TileId.Grass);
          expect(village.has(i)).toBe(false);
        } else if (!isGardenThing(world, x, y)) {
          // (Its garden came later.)
          expect(reached[i], `${String(x)},${String(y)}`).toBe(1);
        }
      }
    }
  });

  it.each(SEEDS)('moves nothing built: only nature makes way for it (seed %i)', (seed) => {
    const before = contextBefore(seed);
    const after = placePostOffice(before);
    const key = (o: WorldObject): string => `${o.kind} ${String(o.x)},${String(o.y)}`;
    const kept = new Set(after.objects.map(key));
    for (const o of before.objects) {
      if (!kept.has(key(o))) expect(clearsForGlade(o) || makesWay(o), o.kind).toBe(true);
    }
    expect(after.objects.filter((o) => o.kind === 'post_office')).toHaveLength(1);
    expect(after.terrain).toEqual(before.terrain);
  });

  it('is required: an island without one fails validation', () => {
    const after = placePostOffice(contextBefore(46));
    const without = { ...after, objects: after.objects.filter((o) => o.kind !== 'post_office') };
    expect(validateGeneration(without).map((i) => i.code)).toContain('post-office-missing');
  });
});
