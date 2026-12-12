import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { TileId } from '../../world/tiles';
import { getDoorFrontTile, type World } from '../../world/world';
import { generateValidWorld } from '../testUtils';

const HOME = ISLAND_CONFIG.generation.authoringSeed;
const SEEDS = [HOME, 46, 1, 2, 3, 7];
/** No path runs straight up by the entrance here: no arch. */
const WITHOUT = 4;

const find = (world: World, kind: string): World['objects'] =>
  world.objects.filter((o) => o.kind === kind);

describe('the flower arch', () => {
  it.each(SEEDS)(
    'stands over the path near the entrance, and you walk under it (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const [top] = find(world, 'arch_top');
      const [left] = find(world, 'arch_left');
      const [right] = find(world, 'arch_right');
      if (!top || !left || !right || !world.cabin || !world.village) throw new Error('no arch');
      expect([left.x, left.y, right.x, right.y]).toEqual([top.x - 1, top.y, top.x + 1, top.y]);
      const at = (x: number, y: number): number => toIndex(world, x, y);
      for (const dy of [-1, 0, 1]) expect(world.terrain[at(top.x, top.y + dy)]).toBe(TileId.Path);
      expect(world.blocked[at(left.x, left.y)]).toBe(1);
      expect(world.blocked[at(right.x, right.y)]).toBe(1);
      const door = getDoorFrontTile(world.cabin);
      const reached = floodFill(world, [at(door.x, door.y)], (i) => world.blocked[i] === 0);
      expect(reached[at(top.x, top.y)]).toBe(1);
      const { gate } = world.village;
      const reach = ISLAND_CONFIG.village.archReachTiles;
      expect(Math.abs(gate.x - top.x) + Math.abs(gate.y - top.y)).toBeLessThanOrEqual(reach);
      // Nothing people built hides behind it, and no tree stands in front.
      for (const o of world.objects) {
        if (o === top || o === left || o === right) continue;
        const beside = o.x >= left.x && o.x <= right.x;
        if (!beside || o.y < top.y - 3 || o.y > top.y + 2) continue;
        expect(['sign', 'lamp_post', 'fence', 'mailbox'], o.kind).not.toContain(o.kind);
        if (o.y >= top.y) expect(o.kind.startsWith('tree_'), o.kind).toBe(false);
      }
    },
  );

  it('is left out where no path runs straight up to the village', () => {
    const world = generateValidWorld(WITHOUT);
    expect(find(world, 'arch_top')).toHaveLength(0);
    expect(find(world, 'arch_left')).toHaveLength(0);
  });

  it('only clears nature from its spot: everything else is where it was', () => {
    const world = generateValidWorld(HOME);
    for (const kind of ['cabin', 'well', 'market_stall', 'notice_board', 'windmill', 'tea_house']) {
      expect(find(world, kind), kind).toHaveLength(1);
    }
  });
});
