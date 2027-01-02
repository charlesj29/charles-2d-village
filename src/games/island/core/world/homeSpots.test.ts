import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { Workplace } from '../systems/roomShift';
import { BRAM_AT_HOME, BRAMS_CABIN, CABIN_GUEST_SPOTS } from './bramsCabin';
import { BRUNO_AT_HOME, FAMILY_GUEST_SPOTS, FAMILY_HOUSE, ROSA_AT_HOME } from './familyHouse';
import { GARDENER_GUEST_SPOTS, GARDENER_HOUSE, NELL_AT_HOME, POPPY_AT_HOME } from './gardenerHouse';
import { buildInteriorWorld } from './interiors';
import type { World } from './world';

type AnyPlace = Workplace<string>;
const HOMES = [
  ['the family’s', FAMILY_HOUSE, [ROSA_AT_HOME, BRUNO_AT_HOME], FAMILY_GUEST_SPOTS],
  ['Poppy and Nell’s', GARDENER_HOUSE, [POPPY_AT_HOME, NELL_AT_HOME], GARDENER_GUEST_SPOTS],
  ['Bram’s', BRAMS_CABIN, [BRAM_AT_HOME], CABIN_GUEST_SPOTS],
] as const;

/** Every tile one can walk to from the doormat, round whoever stands in the way. */
function reachable(room: World, from: TilePoint, taken: readonly TilePoint[]): Set<number> {
  const inTheWay = new Set(taken.map(({ x, y }) => toIndex(room, x, y)));
  const seen = new Set([toIndex(room, from.x, from.y)]);
  const queue = [...seen];
  for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
    for (const next of [at - 1, at + 1, at - room.width, at + room.width]) {
      if (room.blocked[next] !== 0 || inTheWay.has(next) || seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}
const tilesOf = (places: readonly AnyPlace[]): TilePoint[] =>
  places.flatMap(({ stations }) => stations.map(({ tile }) => tile));

describe.each(HOMES)('standing about at %s', (_name, definition, residents, guests) => {
  const room = buildInteriorWorld(definition);

  it('leaves everybody a way to all they do, with the room full of guests', () => {
    const spots = tilesOf(guests);
    for (const { doormat, stations } of residents as readonly AnyPlace[]) {
      const open = reachable(room, doormat, spots);
      for (const { job, tile } of stations) {
        expect(open.has(toIndex(room, tile.x, tile.y)), job).toBe(true);
      }
    }
  });

  it('gives no two people the same spot', () => {
    const all = tilesOf([...residents, ...guests]).map(({ x, y }) => `${x},${y}`);
    expect(new Set(all).size).toBe(all.length);
  });
});
