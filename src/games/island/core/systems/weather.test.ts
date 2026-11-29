import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import { createGameState, stepGame } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { createWeather, NO_RAIN_YET, rainyTint, updateWeather, type Weather } from './weather';

/** Dice of its own, so tuning the game never changes what is tested. */
const settings = {
  ...ISLAND_CONFIG.weather,
  rollEverySeconds: 10,
  startChance: 0.04,
  stopChance: 0.1,
  rainingOnArrival: 0.25,
};
const STEP = 1 / 10;
const HOUR = 3600;

/** The lengths of the finished dry spells and showers in this long. */
function spells(seed: number, seconds: number): { dry: number[]; rain: number[] } {
  const rng = createRng(seed);
  const weather = createWeather(rng, settings);
  const lengths: { dry: number[]; rain: number[] } = { dry: [], rain: [] };
  let current = 0;
  let was = weather.raining;
  for (let t = 0; t < seconds; t += STEP) {
    updateWeather(weather, rng, STEP, settings);
    current += STEP;
    if (weather.raining === was) continue;
    lengths[was ? 'rain' : 'dry'].push(current);
    current = 0;
    was = weather.raining;
  }
  return lengths;
}

const average = (list: readonly number[]): number =>
  list.reduce((sum, n) => sum + n, 0) / Math.max(1, list.length);

describe('weather', () => {
  it('rolls again and again: the spells average out to the chances, of any length', () => {
    const { dry, rain } = spells(7, 60 * HOUR);
    expect(average(dry) / (settings.rollEverySeconds / settings.startChance)).toBeCloseTo(1, 0);
    expect(average(rain) / (settings.rollEverySeconds / settings.stopChance)).toBeCloseTo(1, 0);
    // Some soon over, some long.
    for (const list of [dry, rain]) {
      expect(Math.min(...list)).toBeLessThan(average(list) / 4);
      expect(Math.max(...list)).toBeGreaterThan(average(list) * 3);
    }
  });

  it('may rain again soon after drying, or not for a long time', () => {
    const { dry } = spells(11, 60 * HOUR);
    expect(dry.some((seconds) => seconds < 60)).toBe(true);
    expect(dry.some((seconds) => seconds > 600)).toBe(true);
  });

  it('is sometimes raining on arrival, as often as the settings say', () => {
    let raining = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const weather = createWeather(createRng(seed * 7919), settings);
      if (weather.raining) {
        raining++;
        expect(weather).toMatchObject({ intensity: 1, sinceRain: 0 });
      } else expect(weather).toMatchObject({ intensity: 0, sinceRain: NO_RAIN_YET });
    }
    expect(Math.abs(raining / 2000 - settings.rainingOnArrival)).toBeLessThan(0.05);
  });

  it('is different every visit, and some visits see no rain', () => {
    const visit = (seed: number): string => {
      const rng = createRng(seed);
      const weather = createWeather(rng, settings);
      let log = '';
      for (let t = 0; t < 300; t += STEP) {
        updateWeather(weather, rng, STEP, settings);
        log += weather.raining ? '1' : '0';
      }
      return log;
    };
    const visits = Array.from({ length: 300 }, (_, i) => visit(i * 104729 + 1));
    const dry = visits.filter((log) => !log.includes('1')).length;
    expect(dry).toBeGreaterThan(300 * 0.1);
    expect(dry).toBeLessThan(300 * 0.35);
    expect(new Set(visits).size).toBeGreaterThan(200);
  });

  it('a visit takes its own dice, whatever the island', () => {
    const world = generateValidWorld(46);
    const log = (seed: number): string => {
      const state = createGameState(world, ISLAND_CONFIG, seed);
      let rain = '';
      for (let i = 0; i < 120; i++) {
        for (let k = 0; k < 10; k++) stepGame(state, 0.1, ISLAND_CONFIG);
        rain += state.weather.raining ? '1' : '0';
      }
      return rain;
    };
    const logs = [1, 2, 3, 4, 5, 6].map(log);
    expect(new Set(logs).size).toBeGreaterThan(1);
    expect(log(3)).toBe(logs[2]);
  });

  it('can be kept dry, or wet, by the chances', () => {
    const dry = { ...settings, startChance: 0, rainingOnArrival: 0 };
    const wet = { ...settings, stopChance: 0, rainingOnArrival: 1 };
    for (const [chances, expected] of [
      [dry, false],
      [wet, true],
    ] as const) {
      const rng = createRng(3);
      const weather = createWeather(rng, chances);
      for (let t = 0; t < HOUR; t += STEP) updateWeather(weather, rng, STEP, chances);
      expect(weather.raining).toBe(expected);
    }
  });

  it('eases in and out: no sudden jumps', () => {
    const rng = createRng(5);
    const weather = createWeather(rng, settings);
    let previous = weather.intensity;
    for (let t = 0; t < HOUR; t += STEP) {
      updateWeather(weather, rng, STEP, settings);
      expect(Math.abs(weather.intensity - previous)).toBeLessThanOrEqual(
        STEP / settings.fadeSeconds + 1e-9,
      );
      previous = weather.intensity;
    }
  });

  it('greys the light by the shower', () => {
    expect(rainyTint([1, 1, 1], 0, settings)).toEqual([1, 1, 1]);
    expect(rainyTint([1, 1, 1], 1, settings)).toEqual([...settings.rainTint]);
  });

  it('counts the seconds since the last shower stopped', () => {
    const never = { ...settings, startChance: 0, stopChance: 1 };
    const weather: Weather = { raining: true, timeLeft: 0.5, intensity: 1, sinceRain: 0 };
    const rng = createRng(4);
    updateWeather(weather, rng, 0.1, never);
    expect(weather.sinceRain).toBe(0);
    for (let i = 0; i < 20; i++) updateWeather(weather, rng, 0.1, never);
    expect(weather.raining).toBe(false);
    expect(weather.sinceRain).toBeGreaterThan(1);
  });
});
