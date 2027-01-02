import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { cocoaIsHot, cocoaStand } from './cocoaStand';
import { roamTiles } from './routine';
import { makeTestWorld } from './testWorld';

const NOWHERE: ReadonlySet<number> = new Set();
const snow = Array.from({ length: 9 }, () => ','.repeat(9));
const entry = { x: 4, y: 1 };

describe('the cocoa stand', () => {
  it('stands a little way from the ice, with open ground all round and two places on either side', () => {
    const world = makeTestWorld(snow);
    const stand = cocoaStand(world, roamTiles(world), entry, NOWHERE);
    if (!stand) throw new Error('no stand');
    const { tile, spots } = stand;
    expect(Math.max(Math.abs(tile.x - entry.x), Math.abs(tile.y - entry.y))).toBe(2);
    expect(spots.map((s) => [s.goal.x - tile.x, s.goal.y - tile.y, s.facing])).toEqual([
      [-1, 0, 'right'],
      [1, 0, 'left'],
      [-1, 1, 'right'],
      [1, 1, 'left'],
    ]);
  });

  it('keeps off the places it is told to, and is left out where there is no room', () => {
    const world = makeTestWorld(snow);
    const roam = roamTiles(world);
    const first = cocoaStand(world, roam, entry, NOWHERE);
    const taken = new Set(first ? [toIndex(world, first.tile.x, first.tile.y)] : []);
    const second = cocoaStand(world, roam, entry, taken);
    if (!first || !second) throw new Error('no stand');
    const apart = Math.max(
      Math.abs(first.tile.x - second.tile.x),
      Math.abs(first.tile.y - second.tile.y),
    );
    expect(apart).toBeGreaterThan(1);
    expect(cocoaStand(world, roam, entry, roam)).toBeNull();
  });

  it('is hot from late morning into the evening', () => {
    const hot = [0.1, 0.3, 0.5, 0.8, 0.97].map((time) => cocoaIsHot(time, ISLAND_CONFIG.cocoa));
    expect(hot).toEqual([false, false, true, true, false]);
  });
});
