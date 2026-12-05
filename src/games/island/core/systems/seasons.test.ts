import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGameState, seasonOf, skipSeason } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { calendarSeason, seasonAfter, seasonNow, SEASONS } from './seasons';

const SETTINGS = { ...ISLAND_CONFIG.seasons, lengthDays: 3, blendDays: 1 };

describe('the seasons', () => {
  it('follow the calendar for where the island starts (winter round New Year)', () => {
    expect([0, 1, 11].map(calendarSeason)).toEqual(['winter', 'winter', 'winter']);
    expect([2, 3, 4].map(calendarSeason)).toEqual(['spring', 'spring', 'spring']);
    expect([5, 6, 7].map(calendarSeason)).toEqual(['summer', 'summer', 'summer']);
    expect([8, 9, 10].map(calendarSeason)).toEqual(['autumn', 'autumn', 'autumn']);
  });

  it('come round in turn, winter back to spring', () => {
    expect(SEASONS.map(seasonAfter)).toEqual(['summer', 'autumn', 'winter', 'spring']);
  });

  it('each last their days, starting from the arrival', () => {
    const at = (day: number): string => seasonNow(day, 0.5, 'winter', SETTINGS).season;
    expect([0, 1, 2].map(at)).toEqual(['winter', 'winter', 'winter']);
    expect([3, 5, 6, 9, 12].map(at)).toEqual(['spring', 'spring', 'summer', 'autumn', 'winter']);
  });

  it('blend into the next over the last day, never all at once', () => {
    const now = (day: number, time: number): ReturnType<typeof seasonNow> =>
      seasonNow(day, time, 'summer', SETTINGS);
    expect(now(0, 0.5)).toEqual({ season: 'summer', next: 'autumn', blend: 0 });
    expect(now(1, 0.99).blend).toBe(0);
    expect(now(2, 0).blend).toBe(0);
    expect(now(2, 0.5).blend).toBeCloseTo(0.5);
    expect(now(2, 0.999).blend).toBeGreaterThan(0.99);
    // Midnight: the next season has fully arrived, and starts unblended.
    expect(now(3, 0)).toEqual({ season: 'autumn', next: 'winter', blend: 0 });
  });

  it('can switch the blend off', () => {
    expect(seasonNow(2, 0.9, 'spring', { ...SETTINGS, blendDays: 0 }).blend).toBe(0);
  });

  it('start the visit in the configured season (summer: the island as painted), and skip on', () => {
    const state = createGameState(generateValidWorld(46), ISLAND_CONFIG);
    expect(state.seasonStart).toBe(ISLAND_CONFIG.seasons.start);
    expect(seasonOf(state, ISLAND_CONFIG).season).toBe(ISLAND_CONFIG.seasons.start);
    skipSeason(state);
    expect(seasonOf(state, ISLAND_CONFIG).season).toBe(seasonAfter(ISLAND_CONFIG.seasons.start));
  });
});
