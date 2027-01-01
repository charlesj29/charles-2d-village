import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { createGameState } from '../../game/gameState';
import { computeBlockedMask } from '../../world/collision';
import { OBJECT_REGISTRY, type ObjectKind } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, type World } from '../../world/world';
import { createInitialContext, type GenerationContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { makesWay } from '../quietSpots';
import { placesOn, samePlaces } from '../villagePlaces';
import { dressGardens } from './dressGardens';

const SEEDS = [1, 5, 7, 20, 23, 24, ISLAND_CONFIG.generation.authoringSeed];
const BESIDE_HOUSES: readonly ObjectKind[] = [
  'bicycle',
  'flower_barrow',
  'bird_bath',
  'parcel_cart',
  'watering_can',
  'milk_churns',
];

interface Island {
  readonly before: GenerationContext;
  readonly after: GenerationContext;
  readonly world: World;
}

const made = new Map<number, Island>();
function island(seed: number): Island {
  const known = made.get(seed);
  if (known) return known;
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let before = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const step of GENERATION_STEPS) {
    if (step === dressGardens) break;
    before = step(before);
  }
  const found = { before, after: dressGardens(before), world: result.world };
  made.set(seed, found);
  return found;
}

/** The finished island as it would be without its gardens. */
const without = ({ before, world }: Island): World => ({
  ...world,
  objects: before.objects,
  occupancy: before.occupancy,
  blocked: computeBlockedMask(before.size, before.terrain, before.objects),
});

describe('the gardens', () => {
  it.each(SEEDS)('give a village its hedges and its flower borders (seed %i)', (seed) => {
    const { before, after } = island(seed);
    const count = (context: GenerationContext, kinds: readonly ObjectKind[]): number =>
      context.objects.filter(({ kind }) => kinds.includes(kind)).length;
    expect(count(after, ['hedge'])).toBeGreaterThan(8);
    expect(count(after, BESIDE_HOUSES)).toBeGreaterThan(2);
    expect(after.terrain).toBe(before.terrain);
  });

  it.each(SEEDS)('leave everyone in the village their places (seed %i)', (seed) => {
    const { before, after, world } = island(seed);
    const was = placesOn(before, world.spawn);
    const now = placesOn(after, world.spawn);
    if (!was || !now) throw new Error('no village');
    expect(samePlaces(was, now)).toBe(true);
  });

  it.each(SEEDS)('leave room for every event, and for the kids to play (seed %i)', (seed) => {
    const events = (world: World): unknown => {
      const state = createGameState(world, ISLAND_CONFIG);
      return {
        picnic: Boolean(state.picnic),
        seats: state.harvest.place?.seats.length,
        merchant: Boolean(state.merchant.plan),
        tree: Boolean(state.festivalTree),
        playground: state.playmates?.playground,
      };
    };
    expect(events(island(seed).world)).toEqual(events(without(island(seed))));
  });

  it.each(SEEDS)('stand on grass, clear of every door (seed %i)', (seed) => {
    const { before, after } = island(seed);
    const old = new Set(before.objects.map(({ kind, x, y }) => `${kind} ${x} ${y}`));
    const doors = new Set(
      after.objects
        .filter(({ kind }) => OBJECT_REGISTRY[kind].door)
        .map((object) =>
          toIndex(after.size, getDoorFrontTile(object).x, getDoorFrontTile(object).y),
        ),
    );
    for (const { kind, x, y } of after.objects) {
      if (old.has(`${kind} ${x} ${y}`)) continue;
      for (let i = 0; i < OBJECT_REGISTRY[kind].footprint.width; i++) {
        const tile = toIndex(after.size, x + i, y);
        expect(after.terrain[tile], kind).toBe(TileId.Grass);
        expect(doors.has(tile), kind).toBe(false);
      }
    }
  });

  it.each(SEEDS)('take away only flowers and tufts (seed %i)', (seed) => {
    const { before, after } = island(seed);
    const kept = new Set(after.objects.map(({ kind, x, y }) => `${kind} ${x} ${y}`));
    for (const object of before.objects) {
      if (!kept.has(`${object.kind} ${object.x} ${object.y}`)) expect(makesWay(object)).toBe(true);
    }
  });

  it('are the same every time', () => {
    const { before, after } = island(7);
    expect(dressGardens(before).objects).toEqual(after.objects);
  });
});
