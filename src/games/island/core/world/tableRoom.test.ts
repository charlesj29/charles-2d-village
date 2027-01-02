import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { FARM_TABLES, FARMHOUSE } from './farmhouse';
import { INN, INN_TABLES } from './inn';
import { buildInteriorWorld, type InteriorDefinition } from './interiors';
import type { TableRoom } from './tableRoom';
import { TEA_HOUSE, TEA_TABLES } from './teaHouse';

/** Every tile you can walk to from the doormat, round whoever sits (they take up the tile below their chair). */
function reachable(
  room: InteriorDefinition,
  { doormat }: TableRoom,
  sitting: readonly TilePoint[],
): ReadonlySet<number> {
  const world = buildInteriorWorld(room);
  const at = (x: number, y: number): number => toIndex(world, x, y);
  const taken = new Set(sitting.map(({ x, y }) => at(x, y)));
  const seen = new Set([at(doormat.x, doormat.y)]);
  const queue: TilePoint[] = [doormat];
  for (let next = queue.pop(); next; next = queue.pop()) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      // prettier-ignore
      const x = next.x + dx;
      const y = next.y + dy;
      if (x < 0 || y < 0 || x >= world.width || y >= world.height) continue;
      const tile = at(x, y);
      if (seen.has(tile) || world.blocked[tile] !== 0 || taken.has(tile)) continue;
      seen.add(tile);
      queue.push({ x, y });
    }
  }
  return seen;
}

const ROOMS: readonly (readonly [string, InteriorDefinition, TableRoom])[] = [
  ['the inn', INN, INN_TABLES],
  ['the tea house', TEA_HOUSE, TEA_TABLES],
  ['the farmhouse', FARMHOUSE, FARM_TABLES],
];

describe.each(ROOMS)('%s', (_, room, tables) => {
  const world = buildInteriorWorld(room);
  const below = ({ x, y }: TilePoint): TilePoint => ({ x, y: y + 1 });
  const index = ({ x, y }: TilePoint): number => toIndex(world, x, y);
  const everyone = tables.seats.map(({ chair }) => below(chair));

  it('leaves the way from the door to the work and to every table open with every seat taken', () => {
    const open = reachable(room, tables, everyone);
    for (const spot of [tables.counter, tables.pot, ...tables.seats.map((seat) => seat.serve)]) {
      expect(open.has(index(spot.tile)), JSON.stringify(spot.tile)).toBe(true);
    }
  });

  it('lets the last one to come reach the last free seat, whichever it is', () => {
    everyone.forEach((free) => {
      const open = reachable(
        room,
        tables,
        everyone.filter((seat) => seat !== free),
      );
      expect(open.has(index(free)), JSON.stringify(free)).toBe(true);
    });
  });
});
