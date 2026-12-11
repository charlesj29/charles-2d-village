import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { weatherMotion } from './weatherMotion';

const SETTINGS = ISLAND_CONFIG.accessibility;

describe('weather motion', () => {
  it('moves as usual unless motion is reduced', () => {
    expect(weatherMotion(false, SETTINGS)).toEqual({ fall: 1, density: 1, flash: 1 });
  });

  it('reduced: slower, sparser rain and snow, and no lightning flash', () => {
    const calm = weatherMotion(true, SETTINGS);
    expect(calm.flash).toBe(0);
    expect(calm.fall).toBeGreaterThan(0);
    expect(calm.fall).toBeLessThan(1);
    expect(calm.density).toBeGreaterThan(0);
    expect(calm.density).toBeLessThan(1);
  });
});
