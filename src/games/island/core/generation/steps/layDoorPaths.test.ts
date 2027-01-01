import { describe, expect, it } from 'vitest';
import { CARDINAL_DIRECTIONS, floodFill, forEachNeighbor, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile } from '../../world/world';
import { createInitialContext, type GenerationContext } from '../context';
import { attemptSeed, generateWorld } from '../generateWorld';
import { GENERATION_STEPS } from '../pipeline';
import { makesWay } from '../quietSpots';
import { layDoorPaths } from './layDoorPaths';

const SEEDS = [1, 2, 3, 7, 12, 14, 27, ISLAND_CONFIG.generation.authoringSeed];

function beforeAndAfter(seed: number): { before: GenerationContext; after: GenerationContext } {
  const result = generateWorld(seed, ISLAND_CONFIG);
  if (!result.ok) throw new Error('no world');
  let before = createInitialContext(attemptSeed(seed, result.attempts - 1), ISLAND_CONFIG);
  for (const step of GENERATION_STEPS) {
    if (step === layDoorPaths) break;
    before = step(before);
  }
  return { before, after: layDoorPaths(before) };
}

describe('the paths to the doors', () => {
  it.each(SEEDS)('lead from every door to the cottage, on foot (seed %i)', (seed) => {
    const { after } = beforeAndAfter(seed);
    const { size, terrain, objects, cabin } = after;
    if (!cabin) throw new Error('no cottage');
    const home = getDoorFrontTile(cabin);
    // (A trail fades out on sand, so the beach counts as part of the way.)
    const way = floodFill(size, [toIndex(size, home.x, home.y)], (i) =>
      [TileId.Path, TileId.Sand, TileId.Dock].some((id) => id === terrain[i]),
    );
    for (const object of objects) {
      if (!OBJECT_REGISTRY[object.kind].door) continue;
      const door = getDoorFrontTile(object);
      expect(way[toIndex(size, door.x, door.y)], object.kind).toBe(1);
    }
  });

  it.each(SEEDS)('change only grass, and clear only flowers and tufts (seed %i)', (seed) => {
    const { before, after } = beforeAndAfter(seed);
    after.terrain.forEach((id, i) => {
      if (id === before.terrain[i]) return;
      expect(before.terrain[i]).toBe(TileId.Grass);
      expect(id).toBe(TileId.Path);
      forEachNeighbor(after.size, i, CARDINAL_DIRECTIONS, (n) => {
        expect(after.terrain[n]).not.toBe(TileId.Cliff);
      });
    });
    const kept = new Set(after.objects.map(({ kind, x, y }) => `${kind} ${x} ${y}`));
    for (const object of before.objects) {
      if (!kept.has(`${object.kind} ${object.x} ${object.y}`)) expect(makesWay(object)).toBe(true);
    }
  });

  it('are the same every time', () => {
    const { before, after } = beforeAndAfter(3);
    expect(layDoorPaths(before).terrain).toEqual(after.terrain);
  });
});
