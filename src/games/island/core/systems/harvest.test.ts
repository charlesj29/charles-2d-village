import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { campfireEvening } from './campfire';
import { harvestDay, harvestHours, HARVESTERS, harvestTiles } from './harvest';
import { merchantDay } from './merchant';
import { seasonNow, SEASONS } from './seasons';
import { generateValidWorld } from '../generation/testUtils';
import { createGameState } from '../game/gameState';
import { TileId } from '../world/tiles';
import { toIndex } from '@/shared/engine/grid';

const YEAR = ISLAND_CONFIG.seasons.lengthDays * SEASONS.length;

describe('the harvest day', () => {
  it.each(SEASONS)(
    'comes once a year, in full autumn, never on the merchant’s day (%s)',
    (start) => {
      const days = Array.from({ length: YEAR * 2 }, (_, d) => d).filter((d) =>
        harvestDay(d, start, ISLAND_CONFIG),
      );
      expect(days).toHaveLength(2);
      expect((days[1] ?? 0) - (days[0] ?? 0)).toBe(YEAR);
      for (const day of days) {
        const now = seasonNow(day, ISLAND_CONFIG.harvest.hours[1], start, ISLAND_CONFIG.seasons);
        expect(now).toMatchObject({ season: 'autumn', blend: 0 });
        expect(merchantDay(day, start, ISLAND_CONFIG)).toBe(false);
      }
    },
  );

  it('ends sooner with a campfire to walk to', () => {
    const { hours, toBeforeCampfire } = ISLAND_CONFIG.harvest;
    for (const day of [0, 1, 2]) {
      const until = campfireEvening(day, ISLAND_CONFIG.campfire) ? toBeforeCampfire : hours[1];
      expect(harvestHours(day, ISLAND_CONFIG)).toEqual([hours[0], until]);
    }
  });
});

describe('the harvest table’s place', () => {
  const seeds = [ISLAND_CONFIG.generation.authoringSeed, 1, 2, 3, 7, 46, 99];
  it('is open grass with a seat for everyone, on most islands', () => {
    let found = 0;
    for (const seed of seeds) {
      const world = generateValidWorld(seed);
      const place = createGameState(world, ISLAND_CONFIG).harvest.place;
      if (!place) continue;
      found++;
      const tiles = harvestTiles(place);
      for (const { x, y } of tiles) {
        const i = toIndex(world, x, y);
        expect([world.blocked[i], world.terrain[i]]).toEqual([0, TileId.Grass]);
      }
      const seats = [...place.seats.map((s) => s.goal), place.yours];
      expect(place.seats).toHaveLength(HARVESTERS.length);
      expect(new Set(seats.map((s) => `${String(s.x)},${String(s.y)}`)).size).toBe(seats.length);
      // (On the benches, and the last two on stools at the ends of the table.)
      const places = [...place.benches, ...place.ends.map((end) => end.goal)];
      for (const seat of seats) expect(places).toContainEqual(seat);
    }
    expect(found).toBeGreaterThan(seeds.length - 2);
  });
});
