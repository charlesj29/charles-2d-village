import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { meteorShowerNight, meteorShowerNow, shootingStarEvery } from './meteorShower';

const SETTINGS = ISLAND_CONFIG.meteorShower;
const [FROM, TO] = SETTINGS.hours;

describe('meteor shower nights', () => {
  it('come every few nights, starting from their offset', () => {
    const nights = Array.from({ length: 20 }, (_, day) => day).filter((day) =>
      meteorShowerNight(day, SETTINGS),
    );
    expect(nights[0]).toBe(SETTINGS.offsetDays);
    for (let i = 1; i < nights.length; i++) {
      expect((nights[i] ?? 0) - (nights[i - 1] ?? 0)).toBe(SETTINGS.everyDays);
    }
    // (The day before the arrival counts too, for the small hours of day 0.)
    expect(meteorShowerNight(SETTINGS.offsetDays - SETTINGS.everyDays, SETTINGS)).toBe(true);
  });

  it('run from the evening through midnight into the small hours, and not by day', () => {
    const day = SETTINGS.offsetDays;
    expect(meteorShowerNow(day, FROM - 0.01, SETTINGS)).toBe(false);
    expect(meteorShowerNow(day, FROM + 0.01, SETTINGS)).toBe(true);
    expect(meteorShowerNow(day + 1, TO - 0.01, SETTINGS)).toBe(true);
    expect(meteorShowerNow(day + 1, TO + 0.01, SETTINGS)).toBe(false);
    expect(meteorShowerNow(day, 0.5, SETTINGS)).toBe(false);
    // The small hours of the shower's own day belong to the night before.
    expect(meteorShowerNow(day, TO - 0.01, SETTINGS)).toBe(false);
  });

  it('make shooting stars come far more often while on', () => {
    const day = SETTINGS.offsetDays;
    expect(shootingStarEvery(7, 1.5, day, FROM + 0.05, SETTINGS)).toBe(1.5);
    expect(shootingStarEvery(7, 1.5, day + 1, 0.5, SETTINGS)).toBe(7);
  });
});
