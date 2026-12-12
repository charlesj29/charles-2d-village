import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createGameState, seasonOf, skipSeason, snowingSeason, wetGround } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import {
  calendarSeason,
  driftOf,
  seasonAfter,
  seasonLife,
  seasonNow,
  seasonShown,
  SEASONS,
  snowsInstead,
  seasonAmount,
  winterAmount,
  winterTint,
} from './seasons';
import { wetness } from './puddles';
import { wearsWinterCoat } from './rainyDay';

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

  it('brings butterflies and fireflies in spring and summer, crickets in summer and autumn', () => {
    const life = (season: (typeof SEASONS)[number]) =>
      seasonLife({ season, next: seasonAfter(season), blend: 0 });
    expect(SEASONS.map((s) => life(s).butterflies)).toEqual([true, true, false, false]);
    expect(SEASONS.map((s) => life(s).fireflies)).toEqual([true, true, false, false]);
    expect(SEASONS.map((s) => life(s).crickets)).toEqual([false, true, true, false]);
    expect(life('winter').birds).toBeLessThan(1);
    expect(life('summer').birds).toBe(1);
    expect(life('winter').steam).toBeGreaterThan(life('summer').steam);
  });

  it('wraps the villagers up warm in winter, but not in the hot spring nor indoors', () => {
    const state = createGameState(generateValidWorld(46), ISLAND_CONFIG);
    const villager = state.villagers.find((v) => !v.hidden) ?? state.villagers[0];
    if (!villager) throw new Error('no villager');
    Object.assign(villager, { hidden: false, activity: 'wander' });
    expect(wearsWinterCoat(villager, true)).toBe(true);
    expect(wearsWinterCoat(villager, false)).toBe(false);
    Object.assign(villager, { activity: 'soak' });
    expect(wearsWinterCoat(villager, true)).toBe(false);
    Object.assign(villager, { activity: 'wander', hidden: true });
    expect(wearsWinterCoat(villager, true)).toBe(false);
  });

  it('says how wintry it is: in full in winter, fading in and out at either end', () => {
    expect(winterAmount({ season: 'winter', next: 'spring', blend: 0 })).toBe(1);
    expect(winterAmount({ season: 'winter', next: 'spring', blend: 0.25 })).toBe(0.75);
    expect(winterAmount({ season: 'autumn', next: 'winter', blend: 0.4 })).toBe(0.4);
    expect(winterAmount({ season: 'summer', next: 'autumn', blend: 0.9 })).toBe(0);
  });

  it('says how far any season is in', () => {
    expect(seasonAmount({ season: 'spring', next: 'summer', blend: 0.25 }, 'spring')).toBe(0.75);
    expect(seasonAmount({ season: 'summer', next: 'autumn', blend: 0.25 }, 'autumn')).toBe(0.25);
    expect(seasonAmount({ season: 'autumn', next: 'autumn', blend: 0 }, 'autumn')).toBe(1);
    expect(seasonAmount({ season: 'summer', next: 'autumn', blend: 0.5 }, 'spring')).toBe(0);
  });

  it('cools the light outdoors as far as winter is in', () => {
    const cold = [0.9, 0.95, 1] as const;
    expect(winterTint([1, 1, 1], 0, cold)).toEqual([1, 1, 1]);
    expect(winterTint([1, 1, 1], 1, cold)).toEqual([0.9, 0.95, 1]);
    const half = winterTint([0.5, 0.5, 0.5], 0.5, cold);
    expect(half[0]).toBeCloseTo(0.475);
    expect(half[2]).toBeCloseTo(0.5);
  });

  it('keeps a low sun warm over the snow, rosy instead of yellow', () => {
    const cold = [0.9, 0.95, 1] as const;
    const gold = [1, 0.92, 0.78] as const;
    const onSnow = winterTint(gold, 1, cold);
    expect(onSnow[0]).toBe(1);
    expect(onSnow[2]).toBeGreaterThan(gold[2]);
    expect(onSnow[2]).toBeLessThan(onSnow[1]);
    expect(winterTint(gold, 0, cold)).toEqual([...gold]);
    // (By night the light is blue: winter cools it as before.)
    expect(winterTint([0.4, 0.46, 0.78], 1, cold)[0]).toBeCloseTo(0.36);
  });
});
