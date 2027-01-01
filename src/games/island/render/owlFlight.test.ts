import { describe, expect, it } from 'vitest';
import { OWL_FLYING_FRAMES } from '../assets/paintCritters';
import { OWL_FLIGHT_SECONDS, owlFlight, owlWings } from './owlFlight';

describe('the owl’s flight', () => {
  it('starts and ends on its branch, and drops a little as it lets go', () => {
    expect(owlFlight(0, 1).dx).toBeCloseTo(0);
    expect(owlFlight(0, 1).lift).toBeCloseTo(0);
    expect(owlFlight(0.1, 1).lift).toBeLessThan(0);
    expect(owlFlight(0.5, 1).lift).toBeGreaterThan(0);
  });

  it('goes the way it is told, without a jump, until it is out of the picture', () => {
    for (const direction of [-1, 1] as const) {
      let before = owlFlight(0, direction);
      for (let s = 0; s <= OWL_FLIGHT_SECONDS; s += 1 / 60) {
        const now = owlFlight(s / OWL_FLIGHT_SECONDS, direction);
        expect((now.dx - before.dx) * direction).toBeGreaterThanOrEqual(0);
        expect(Math.hypot(now.dx - before.dx, now.lift - before.lift)).toBeLessThan(5);
        before = now;
      }
      expect(Math.abs(before.dx)).toBeGreaterThan(500);
      expect(before.lift).toBeGreaterThan(200);
    }
  });

  it('glides more than it beats its wings', () => {
    const seen = Array.from({ length: 300 }, (_, i) => owlWings(i / 60));
    expect(new Set(seen).size).toBe(3);
    const gliding = seen.filter((frame) => frame === OWL_FLYING_FRAMES.glide).length;
    expect(gliding).toBeGreaterThan(seen.length / 2);
  });
});
