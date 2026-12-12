import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { foxPlaces, foxWays, wayTo } from './foxWays';
import { makeTestWorld, TEST_TILE } from './testWorld';

const NOBODY: ReadonlySet<number> = new Set();
const meadow = [',,,,,,,', ',,,,,,,', ',,,,,,,', ',,,,,,,', ',,,,,,,'];
const fenceAcross = Array.from({ length: 7 }, (_, x) => ({ kind: 'fence' as const, x, y: 2 }));

describe("the fox's ways", () => {
  it('goes straight there over open ground', () => {
    const world = makeTestWorld(meadow);
    const way = wayTo(world, foxWays(world, 0, NOBODY, []), 4 * 7 + 4, TEST_TILE);
    expect(way).toHaveLength(4); // diagonally
    expect(way?.at(-1)).toEqual({ x: 4.5 * TEST_TILE, y: 4.5 * TEST_TILE, leap: false });
  });

  it('leaps a fence in its way, landing on the far side', () => {
    const world = makeTestWorld(meadow, fenceAcross);
    const way = wayTo(world, foxWays(world, 3, NOBODY, []), 4 * 7 + 3, TEST_TILE) ?? [];
    expect(way.filter((point) => point.leap)).toHaveLength(1);
    expect(way.every((point) => Math.floor(point.y / TEST_TILE) !== 2)).toBe(true);
  });

  it('never leaps anything else', () => {
    const rocks = fenceAcross.map((o) => ({ ...o, kind: 'rock' as const }));
    const world = makeTestWorld(meadow, rocks);
    expect(wayTo(world, foxWays(world, 3, NOBODY, []), 4 * 7 + 3, TEST_TILE)).toBeNull();
  });

  it('keeps clear of somebody standing in the way, and of tiles that are taken', () => {
    const world = makeTestWorld(meadow);
    const somebody = [{ x: 3, y: 2, tiles: 2 }];
    const way = wayTo(world, foxWays(world, 14, NOBODY, somebody), 20, TEST_TILE) ?? [];
    expect(way.length).toBeGreaterThan(0);
    for (const point of way) {
      const away = Math.hypot(point.x / TEST_TILE - 3.5, point.y / TEST_TILE - 2.5);
      expect(away).toBeGreaterThan(1.2);
    }
    const taken = new Set([1, 8, 15, 22, 29]); // a whole column
    expect(wayTo(world, foxWays(world, 14, taken, []), 20, TEST_TILE)).toBeNull();
  });

  it('has somewhere to hide and to stop on every island', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const world = generateValidWorld(seed);
      const { dens, stops, sniffs } = foxPlaces(world, ISLAND_CONFIG.fox.denTiles, TEST_TILE);
      expect(dens.length, `dens, seed ${String(seed)}`).toBeGreaterThan(0);
      expect(stops.length, `stops, seed ${String(seed)}`).toBeGreaterThan(20);
      expect(sniffs.size, `sniffs, seed ${String(seed)}`).toBeGreaterThan(0);
      for (const tile of sniffs.keys()) expect(stops).toContain(tile);
      const ways = foxWays(world, stops[0] ?? 0, NOBODY, []);
      const reached = dens.filter((den) => Number.isFinite(ways.cost[den.tile] ?? Infinity));
      expect(reached.length, `reachable dens, seed ${String(seed)}`).toBeGreaterThan(0);
    }
  });
});
