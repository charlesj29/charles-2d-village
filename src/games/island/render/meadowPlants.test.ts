import { describe, expect, it } from 'vitest';
import { MEADOW_SPRITE } from '../assets/paintMeadow';
import { ISLAND_CONFIG } from '../core/config';
import type { MeadowTile } from '../core/systems/meadows';
import { SEASONS, type SeasonNow } from '../core/systems/seasons';
import { meadowBatches, meadowSpots } from './meadowPlants';
import { plantsOut } from './plantBatches';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const SETTINGS = ISLAND_CONFIG.meadows;
/** A square drift, tiles 10..15 each way. */
const drift: MeadowTile[] = Array.from({ length: 36 }, (_, i) => ({
  x: 10 + (i % 6),
  y: 10 + Math.floor(i / 6),
  lush: 1,
  drift: 0,
}));
const spots = meadowSpots(drift, SETTINGS, TILE);

describe('the meadow plants', () => {
  it('grow as thickly as asked and never hang over the sides of their drift', () => {
    expect(spots).toHaveLength(drift.length * SETTINGS.perTile.lush);
    for (const { x, y } of spots) {
      expect(x - MEADOW_SPRITE.width / 2).toBeGreaterThanOrEqual(10 * TILE);
      expect(x + MEADOW_SPRITE.width / 2).toBeLessThanOrEqual(16 * TILE);
      expect(y).toBeGreaterThan(10 * TILE);
      expect(y).toBeLessThan(16 * TILE);
    }
  });

  it('stand anywhere across a drift, so no columns show', () => {
    const offsets = new Set(spots.map(({ x }) => x % TILE));
    expect(offsets.size).toBeGreaterThan(TILE - 3);
  });

  it('are thinner at the edge of a drift', () => {
    const edge = meadowSpots([{ x: 3, y: 3, lush: 0, drift: 0 }], SETTINGS, TILE);
    expect(edge).toHaveLength(SETTINGS.perTile.edge);
  });

  it('have a batch for every season, together holding every plant', () => {
    const batches = meadowBatches(spots, SEASONS);
    for (const season of SEASONS) {
      const own = batches.filter((batch) => batch.season === season);
      const count = own.reduce((sum, { instances }) => sum + instances.length, 0);
      expect(count).toBe(spots.length);
    }
  });

  it.each([0, 0.3, 0.75, 1])('show each plant in exactly one season (blend %f)', (blend) => {
    const now: SeasonNow = { season: 'summer', next: 'autumn', blend };
    for (const { turnsAt } of spots) {
      const out = SEASONS.filter((season) => {
        const [from, to] = plantsOut(season, now);
        return turnsAt >= from && turnsAt < to;
      });
      expect(out).toEqual([turnsAt < blend || blend >= 1 ? 'autumn' : 'summer']);
    }
  });
});
