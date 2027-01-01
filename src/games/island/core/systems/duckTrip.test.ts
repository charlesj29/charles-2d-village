import { describe, expect, it } from 'vitest';
import { areOnTheLake, familyFlightSeconds, stepDuckTrip, type DuckTrip } from './duckTrip';

const STEP = 1 / 60;
const FLIGHT = 2;

function steps(trip: DuckTrip | null, away: boolean, seconds: number): DuckTrip {
  let now = trip;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    now = stepDuckTrip(now, away, 'right', STEP, FLIGHT);
  }
  if (!now) throw new Error('no step taken');
  return now;
}

describe('the ducks’ trip for the winter', () => {
  it('are simply on the lake, or not, at the first look', () => {
    expect(steps(null, false, STEP).mode).toBe('here');
    expect(steps(null, true, STEP).mode).toBe('away');
    expect(areOnTheLake(null)).toBe(true);
  });

  it('fly off, stay away, and fly back', () => {
    const trip = steps(null, false, 1);
    expect(steps(trip, true, 1).mode).toBe('leaving');
    expect(trip.direction).toBe(1);
    expect(areOnTheLake(trip)).toBe(false);
    expect(steps(trip, true, 1.1).mode).toBe('away');
    expect(steps(trip, true, 30).mode).toBe('away');
    expect(steps(trip, false, 1).mode).toBe('returning');
    expect(steps(trip, false, 1.1).mode).toBe('here');
    expect(areOnTheLake(trip)).toBe(true);
  });

  it('finish a flight once they are off, whatever the weather does', () => {
    const trip = steps(steps(null, false, 1), true, 0.5);
    expect(steps(trip, false, 1).mode).toBe('leaving');
    expect(steps(trip, false, 0.6).mode).toBe('returning');
  });

  it('take as long as the last duckling needs', () => {
    expect(familyFlightSeconds(3, { flightSeconds: 6, flightGapSeconds: 0.5 })).toBe(7);
  });
});
