import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { getDoorFrontTile, type WorldObject } from '../../world/world';
import { createInitialContext, type GenerationContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { generateValidWorld } from '../testUtils';
import { validateGeneration } from '../validate';
import { PASTURE, PASTURE_ROWS, placePasture } from './placePasture';

const SEEDS = [46, 1, 2, 3, 7, 12, ISLAND_CONFIG.generation.authoringSeed];

/** The kept attempt's pipeline up to (not including) the pasture, and then with it. */
function aroundPasture(seed: number): { before: GenerationContext; after: GenerationContext } {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no island');
  const upTo = GENERATION_STEPS.indexOf(placePasture);
  const before = GENERATION_STEPS.slice(0, upTo).reduce(
    (c, step) => step(c),
    createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG),
  );
  return { before, after: placePasture(before) };
}

const where = (objects: readonly WorldObject[]): string[] =>
  objects.map((o) => `${o.kind}@${String(o.x)},${String(o.y)}`);

describe("Old Tom's pasture", () => {
  it.each(SEEDS)(
    'a fenced field with a gate, a field shelter and a water trough, open to walk round (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const shelter = world.objects.find((o) => o.kind === 'field_shelter');
      if (!shelter) throw new Error('no pasture');
      const left = shelter.x - 1;
      const top = shelter.y - 1;
      const at = (kind: string, x: number, y: number): boolean =>
        world.objects.some((o) => o.kind === kind && o.x === x && o.y === y);
      PASTURE_ROWS.forEach((row, dy) => {
        [...row].forEach((cell, dx) => {
          if (cell === 'F') expect(at('fence', left + dx, top + dy)).toBe(true);
          if (cell === 'G') expect(at('pasture_gate', left + dx, top + dy)).toBe(true);
        });
      });
      expect(at('pasture_trough', left + 5, top + 1)).toBe(true);
      // The gate can be walked up to from the cottage door.
      const gate = world.objects.find(
        (o) => o.kind === 'pasture_gate' && o.y === top + PASTURE.height - 1 && o.x >= left,
      );
      if (!gate) throw new Error('no gate');
      const cabin = world.objects.find((o) => o.kind === 'cabin');
      if (!cabin) throw new Error('no cottage');
      const door = getDoorFrontTile(cabin);
      const reached = floodFill(
        world,
        [toIndex(world, door.x, door.y)],
        (i) => world.blocked[i] === 0,
      );
      expect(reached[toIndex(world, gate.x, gate.y + 1)]).toBe(1);
    },
  );

  it.each(SEEDS)('only clears nature where it stands; nothing built moves (seed %i)', (seed) => {
    const { before, after } = aroundPasture(seed);
    const shelter = after.objects.find((o) => o.kind === 'field_shelter');
    if (!shelter) throw new Error('no pasture');
    const left = shelter.x - 1;
    const top = shelter.y - 1;
    // The glade: the field and a one-tile walkway round it.
    const inGlade = (o: WorldObject): boolean =>
      o.x >= left - 1 - 1 &&
      o.y >= top - 1 - 1 &&
      o.x <= left + PASTURE.width &&
      o.y <= top + PASTURE.height;
    const pastureKinds = new Set(['fence', 'pasture_gate', 'field_shelter', 'pasture_trough']);
    const beforeKeys = new Set(where(before.objects));
    const afterKeys = new Set(where(after.objects));
    const added = after.objects.filter((o) => !beforeKeys.has(where([o])[0] ?? ''));
    const removed = before.objects.filter((o) => !afterKeys.has(where([o])[0] ?? ''));
    for (const o of added) {
      expect(pastureKinds.has(o.kind), o.kind).toBe(true);
      expect(inGlade(o)).toBe(true);
    }
    for (const o of removed) {
      expect(inGlade(o)).toBe(true);
      expect(['tree', 'bush', 'rock', 'deadwood', 'flower', 'grass', 'ground']).toContain(
        OBJECT_REGISTRY[o.kind].category,
      );
    }
    // Everything else stays, where it was and in the same order.
    expect(where(after.objects.filter((o) => !added.includes(o)))).toEqual(
      where(before.objects.filter((o) => !removed.includes(o))),
    );
    expect(after.terrain).toEqual(before.terrain);
  });

  it('is required beside a farm: an island with a farmhouse but no pasture fails validation', () => {
    const steps = GENERATION_STEPS.filter((step) => step !== placePasture);
    const without = steps.reduce((c, step) => step(c), createInitialContext(46, ISLAND_CONFIG));
    expect(without.objects.some((o) => o.kind === 'farmhouse')).toBe(true);
    expect(validateGeneration(without).map((issue) => issue.code)).toContain('pasture-missing');
  });
});
