import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import { createThunder, flashLight, updateThunder, type Thunder } from './thunder';

const STEP = 1 / 30;
const SETTINGS = ISLAND_CONFIG.thunder;
/** Every summer shower a storm, for the tests. */
const STORMY = { ...SETTINGS, stormChance: 1 };

function rain(
  thunder: Thunder,
  seconds: number,
  summer: boolean,
  settings = STORMY,
  intensity = 1,
): number {
  const rng = createRng(3);
  let flashes = 0;
  for (let i = 0; i < seconds / STEP; i++) {
    updateThunder(thunder, true, intensity, summer, rng, STEP, settings);
    if (thunder.flashAge === 0) flashes += 1;
  }
  return flashes;
}

describe('distant thunder', () => {
  it('flashes now and then in a summer storm, each flash followed by its rumble', () => {
    const thunder = createThunder();
    const flashes = rain(thunder, 120, true);
    expect(flashes).toBeGreaterThanOrEqual(4);
    // Every flash's rumble has rolled in (or the last is still on its way).
    expect(thunder.rumbles).toBeGreaterThanOrEqual(flashes - 1);
    expect(thunder.rumbles).toBeLessThanOrEqual(flashes);
  });

  it('keeps quiet outside summer, in a light shower, and when the shower is no storm', () => {
    expect(rain(createThunder(), 120, false)).toBe(0);
    expect(rain(createThunder(), 120, true, STORMY, SETTINGS.stormFrom - 0.1)).toBe(0);
    expect(rain(createThunder(), 120, true, { ...SETTINGS, stormChance: 0 })).toBe(0);
  });

  it('decides each shower afresh as it starts', () => {
    const thunder = createThunder();
    const rng = createRng(1);
    updateThunder(thunder, true, 1, true, rng, STEP, STORMY);
    expect(thunder.stormy).toBe(true);
    updateThunder(thunder, false, 0, true, rng, STEP, STORMY);
    updateThunder(thunder, true, 1, false, rng, STEP, STORMY);
    expect(thunder.stormy).toBe(false);
  });

  it('flickers briefly: bright within the flash, dark before and after', () => {
    expect(flashLight(SETTINGS.flashSeconds * 0.36, SETTINGS)).toBeGreaterThan(0.8);
    expect(flashLight(SETTINGS.flashSeconds * 1.01, SETTINGS)).toBe(0);
    expect(flashLight(-0.1, SETTINGS)).toBe(0);
    expect(flashLight(createThunder().flashAge, SETTINGS)).toBe(0);
  });
});
