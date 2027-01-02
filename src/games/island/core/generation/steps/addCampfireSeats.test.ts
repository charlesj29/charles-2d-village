import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { createInitialContext, type GenerationContext } from '../context';
import { GENERATION_STEPS } from '../pipeline';
import { reachedFromCabin } from '../quietSpots';
import { addCampfireSeats } from './addCampfireSeats';

const SEEDS = [ISLAND_CONFIG.generation.authoringSeed, 1, 2, 7, 12, 21, 31, 46];
const before = (seed: number): GenerationContext =>
  GENERATION_STEPS.slice(0, GENERATION_STEPS.indexOf(addCampfireSeats)).reduce(
    (c, step) => step(c),
    createInitialContext(seed, ISLAND_CONFIG),
  );
const isSeat = (kind: string): boolean => /^(log_bench|log_stool_|stump_seat_)/.test(kind);
const where = (o: { kind: string; x: number; y: number }): string =>
  `${o.kind}@${String(o.x)},${String(o.y)}`;

describe('more seats round the campfire', () => {
  it.each(SEEDS)('enough for the village and you, each one reached (seed %i)', (seed) => {
    const without = before(seed);
    const context = addCampfireSeats(without);
    const reached = reachedFromCabin(context);
    let places = 0;
    for (const seat of context.objects.filter((o) => isSeat(o.kind))) {
      const { width, height } = OBJECT_REGISTRY[seat.kind].footprint;
      places += width;
      for (let dx = 0; dx < width; dx++) {
        expect(reached[toIndex(context.size, seat.x + dx, seat.y + height)], where(seat)).toBe(1);
      }
    }
    // (Eleven live in the village.)
    expect(places).toBeGreaterThanOrEqual(12);
    // It only adds seats: nothing else moves, and only what grows wild makes way.
    const had = new Set(without.objects.map(where));
    const has = new Set(context.objects.map(where));
    for (const o of context.objects) if (!had.has(where(o))) expect(isSeat(o.kind)).toBe(true);
    for (const o of without.objects) {
      if (has.has(where(o))) continue;
      expect(['flower', 'grass', 'ground']).toContain(OBJECT_REGISTRY[o.kind].category);
    }
    expect(context.terrain).toEqual(without.terrain);
  });
});
