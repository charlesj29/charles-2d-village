import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { auroraAmount, auroraNight } from './aurora';

const settings = ISLAND_CONFIG;
const [FROM, TO] = settings.aurora.hours;
const LENGTH = settings.seasons.lengthDays;

/** The winter nights with the lights, for a visit that starts in winter. */
function winterNights(): number[] {
  return Array.from({ length: LENGTH }, (_, day) => day).filter((day) =>
    auroraNight(day, 'winter', settings),
  );
}

describe('the northern lights', () => {
  it('come on some winter nights, never in other seasons', () => {
    expect(winterNights().length).toBeGreaterThan(0);
    for (let day = 0; day < LENGTH; day++) {
      expect(auroraNight(day, 'summer', settings)).toBe(false);
      expect(auroraNight(day, 'spring', settings)).toBe(false);
    }
    // (Autumn's last evening may already look like winter, as winter blends in.)
    for (let day = 0; day < LENGTH - settings.seasons.blendDays; day++) {
      expect(auroraNight(day, 'autumn', settings)).toBe(false);
    }
  });

  it('fade in after the evening hour, last through midnight, and fade out by morning', () => {
    const [night = 0] = winterNights();
    const fade = settings.aurora.fade;
    expect(auroraAmount(night, FROM - 0.01, 'winter', settings)).toBe(0);
    expect(auroraAmount(night, FROM + fade / 2, 'winter', settings)).toBeCloseTo(0.5, 5);
    expect(auroraAmount(night, 0.99, 'winter', settings)).toBe(1);
    // After midnight it's the next day, but the same night.
    expect(auroraAmount(night + 1, 0.05, 'winter', settings)).toBe(1);
    expect(auroraAmount(night + 1, TO - fade / 2, 'winter', settings)).toBeCloseTo(0.5, 5);
    expect(auroraAmount(night + 1, TO + 0.01, 'winter', settings)).toBe(0);
    expect(auroraAmount(night, 0.5, 'winter', settings)).toBe(0);
  });

  it('stay off on the nights in between', () => {
    const nights = new Set(winterNights());
    for (let day = 0; day < LENGTH; day++) {
      if (!nights.has(day)) expect(auroraAmount(day, 0.95, 'winter', settings)).toBe(0);
    }
  });
});
