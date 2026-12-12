import { describe, expect, it } from 'vitest';
import { fallAt } from './petalFall';

const SECONDS = 5;

describe('a petal falling from a tree of the lane', () => {
  it('comes down from the crown to the ground, never far from the tree', () => {
    for (let seed = 1; seed < 40; seed++) {
      for (let t = 0; t < 30; t += 0.25) {
        const { dx, up } = fallAt(t, seed * 7919 * 65537, SECONDS);
        expect(up).toBeGreaterThanOrEqual(0);
        expect(up).toBeLessThanOrEqual(30);
        expect(Math.abs(dx)).toBeLessThan(36);
      }
    }
  });

  it('falls smoothly, but for starting over', () => {
    let jumps = 0;
    for (let t = 0; t < 60; t += 1 / 60) {
      const a = fallAt(t, 0x1234abcd, SECONDS);
      const b = fallAt(t + 1 / 60, 0x1234abcd, SECONDS);
      if (b.up > a.up) jumps++;
      else expect(Math.hypot(b.dx - a.dx, b.up - a.up)).toBeLessThan(1);
    }
    // (A fall takes about SECONDS.)
    expect(jumps).toBeGreaterThanOrEqual(8);
    expect(jumps).toBeLessThanOrEqual(16);
  });
});
