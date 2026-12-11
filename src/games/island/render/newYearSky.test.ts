import { describe, expect, it } from 'vitest';
import { NEW_YEAR_WATER } from '../core/systems/newYear';
import { burstPlace, reflectionReachPx } from './newYearSky';

const TILE = 16;
/** The largest burst sprite (its widest frame), map pixels across. */
const LARGEST_BURST_PX = 49;
const SKY = [
  { x: 10, y: 20 },
  { x: 14, y: 22 },
  { x: 8, y: 25 },
];

describe('the New Year fireworks over the lake', () => {
  it('reflect only on the open water their spot was picked for', () => {
    for (let n = 0; n < 2000; n++) {
      const burst = burstPlace(n, SKY, 5, TILE);
      expect(burst).not.toBeNull();
      if (!burst) continue;
      const spot = SKY.find(
        (t) =>
          Math.floor(burst.water / TILE) === t.y && Math.abs((t.x + 0.5) * TILE - burst.x) < TILE,
      );
      expect(spot, `firework ${String(n)}`).toBeDefined();
      if (!spot) continue;
      // Down to the bottom of the open rows below its spot...
      const waterBelow = (spot.y + 1 + NEW_YEAR_WATER.below) * TILE - burst.water;
      expect(reflectionReachPx(burst, LARGEST_BURST_PX)).toBeLessThanOrEqual(waterBelow);
      // ...and no wider than the open water either side.
      const half = Math.ceil(LARGEST_BURST_PX / 2);
      expect(burst.x - half).toBeGreaterThanOrEqual((spot.x - NEW_YEAR_WATER.side) * TILE);
      expect(burst.x + half).toBeLessThanOrEqual((spot.x + 1 + NEW_YEAR_WATER.side) * TILE);
      // Burst in the sky over it.
      expect(burst.y).toBeLessThan(burst.water);
    }
  });

  it('go up from every spot, in every colour', () => {
    const spots = new Set<number>();
    const colours = new Set<number>();
    for (let n = 0; n < 500; n++) {
      const burst = burstPlace(n, SKY, 5, TILE);
      if (!burst) continue;
      spots.add(Math.floor(burst.water / TILE));
      colours.add(burst.colour);
    }
    expect(spots.size).toBe(SKY.length);
    expect(colours.size).toBe(5);
  });

  it('has nowhere to go without open lake', () => {
    expect(burstPlace(0, [], 5, TILE)).toBeNull();
  });
});
