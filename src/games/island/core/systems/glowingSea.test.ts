import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { glowingSeaAmount, glowingSeaNight } from './glowingSea';
import { SEASONS } from './seasons';

const { glowingSea, seasons } = ISLAND_CONFIG;
const [FROM, TO] = glowingSea.hours;
const YEAR = seasons.lengthDays * SEASONS.length;
const night = (day: number): boolean => glowingSeaNight(day, 'spring', ISLAND_CONFIG);
const amount = (day: number, time: number): number =>
  glowingSeaAmount(day, time, 'spring', ISLAND_CONFIG);

describe('the glowing sea', () => {
  it('comes on its days of summer, every year, and never in another season', () => {
    const nights = Array.from({ length: YEAR * 2 }, (_, day) => day).filter(night);
    const summer = seasons.lengthDays;
    const once = glowingSea.seasonDays.map((day) => summer + day - 1);
    expect(nights).toEqual([...once, ...once.map((day) => day + YEAR)]);
  });

  it('fades in after dark, lasts past midnight and fades out', () => {
    const first = seasons.lengthDays + (glowingSea.seasonDays[0] ?? 1) - 1;
    expect(amount(first, FROM - 0.01)).toBe(0);
    expect(amount(first, FROM + glowingSea.fade / 2)).toBeCloseTo(0.5, 5);
    expect(amount(first, 0.99)).toBe(1);
    // After midnight it's the next day, but the same night.
    expect(amount(first + 1, 0.02)).toBe(1);
    expect(amount(first + 1, TO - glowingSea.fade / 2)).toBeCloseTo(0.5, 5);
    expect(amount(first + 1, 0.5)).toBe(0);
    // (The night before the first, and the early hours of its day.)
    expect(amount(first, 0.02)).toBe(0);
  });
});
