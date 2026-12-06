import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGameState, seasonOf, skipSeason, snowingSeason, wetGround } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import {
  calendarSeason,
  driftOf,
  seasonAfter,
  seasonNow,
  seasonShown,
  SEASONS,
  snowsInstead,
} from './seasons';
import { wetness } from './puddles';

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

  it('snow falls instead of rain once winter has come in more than half way', () => {
    expect(snowsInstead({ season: 'winter', next: 'spring', blend: 0 })).toBe(true);
    expect(snowsInstead({ season: 'winter', next: 'spring', blend: 0.6 })).toBe(false);
    expect(snowsInstead({ season: 'autumn', next: 'winter', blend: 0.4 })).toBe(false);
    expect(snowsInstead({ season: 'autumn', next: 'winter', blend: 0.6 })).toBe(true);
    expect(seasonShown({ season: 'autumn', next: 'winter', blend: 0.6 })).toBe('winter');
  });

  it('sends petals in spring, leaves in summer, more leaves in autumn, nothing in winter', () => {
    const drift = (season: (typeof SEASONS)[number]): string =>
      driftOf({ season, next: seasonAfter(season), blend: 0 });
    expect(SEASONS.map(drift)).toEqual(['petals', 'leaves', 'autumnLeaves', 'none']);
  });

  it('keeps the ground dry in winter (no puddles, no frogs, no splashing): it snowed', () => {
    const state = createGameState(generateValidWorld(46), ISLAND_CONFIG);
    // Just after a shower.
    Object.assign(state.weather, { raining: false, intensity: 0, sinceRain: 1 });
    state.seasonStart = 'summer';
    expect(snowingSeason(state, ISLAND_CONFIG)).toBe(false);
    expect(wetGround(state, ISLAND_CONFIG)).toBe(wetness(state.weather, ISLAND_CONFIG.afterRain));
    expect(wetGround(state, ISLAND_CONFIG)).toBeGreaterThan(0);
    state.seasonStart = 'winter';
    expect(snowingSeason(state, ISLAND_CONFIG)).toBe(true);
    expect(wetGround(state, ISLAND_CONFIG)).toBe(0);
  });
});
