import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { familyFlightSeconds, type DuckTrip } from '../core/systems/duckTrip';
import { duckFlight, type DuckFlight } from './duckFlight';

const settings = ISLAND_CONFIG.ducks;
const COUNT = 1 + settings.ducklings;
const TOTAL = familyFlightSeconds(COUNT, settings);

const at = (mode: DuckTrip['mode'], seconds: number, id = 0, direction: -1 | 1 = 1): DuckFlight =>
  duckFlight({ mode, seconds, previousSeconds: seconds, direction }, id, 1, settings);

describe('the ducks’ flight', () => {
  it('floats as ever while they are here, and shows nothing while they are away', () => {
    expect(duckFlight(null, 0, 1, settings).stage).toBe('floating');
    expect(at('here', 0).stage).toBe('floating');
    expect(at('away', TOTAL).stage).toBe('away');
  });

  it('runs along the water first, then climbs away, the ducklings after her one by one', () => {
    expect(at('leaving', 0.5)).toMatchObject({ stage: 'running', lift: 0 });
    expect(at('leaving', 3).stage).toBe('flying');
    for (let id = 1; id < COUNT; id++) {
      expect(at('leaving', 2, id).dx).toBeLessThan(at('leaving', 2, id - 1).dx);
      expect(at('leaving', id * settings.flightGapSeconds - 0.01, id).stage).toBe('floating');
    }
    for (let id = 0; id < COUNT; id++) {
      expect(at('leaving', 0, id).stage).toBe('floating');
      expect(at('leaving', TOTAL + 0.01, id).stage).toBe('away');
      expect(at('returning', 0, id).stage).toBe('away');
      expect(at('returning', TOTAL + 0.01, id).stage).toBe('floating');
    }
  });

  it('never jumps, and always flies forwards', () => {
    for (const mode of ['leaving', 'returning'] as const) {
      for (const direction of [-1, 1] as const) {
        let before: DuckFlight | null = null;
        for (let s = 0; s <= TOTAL; s += 1 / 60) {
          const now = at(mode, s, 0, direction);
          if (before && now.stage !== 'away' && before.stage !== 'away') {
            expect((now.dx - before.dx) * direction).toBeGreaterThanOrEqual(0);
            expect(Math.abs(now.dx - before.dx)).toBeLessThan(5);
            expect(Math.abs(now.lift - before.lift)).toBeLessThan(5);
          }
          before = now;
        }
      }
    }
  });

  it('is out of the picture before it is gone', () => {
    const last = at('leaving', settings.flightSeconds - 1 / 60);
    expect(Math.abs(last.dx)).toBeGreaterThan(500);
    expect(last.lift).toBeGreaterThan(300);
  });
});
