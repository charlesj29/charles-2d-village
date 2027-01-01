import { describe, expect, it } from 'vitest';
import { ceilingForm, cloudForm } from './cloudPainter';
import { createNoise, ditherAt } from './pixelTones';

describe('the clouds of the sky views', () => {
  it('are the same every time, and different for each seed', () => {
    expect(cloudForm(3, 120, 40)).toEqual(cloudForm(3, 120, 40));
    expect(cloudForm(3, 120, 40)).not.toEqual(cloudForm(4, 120, 40));
  });

  it('fit their picture, whatever their size', () => {
    for (let seed = 0; seed < 40; seed++) {
      const { width, height, puffs } = cloudForm(seed, 40 + seed * 3, 14 + seed);
      for (const { x, y, r } of puffs) {
        expect(x - r).toBeGreaterThan(-width * 0.1);
        expect(x + r).toBeLessThan(width * 1.1);
        expect(y - r).toBeGreaterThan(-height * 0.1);
      }
    }
  });

  it('the rain ceiling reaches across the whole view, without a gap', () => {
    for (const form of [ceilingForm(9, 384, 54), ceilingForm(9, 195, 54)]) {
      for (let x = 0; x < form.width; x++) {
        const covered = form.puffs.some((puff) =>
          [-form.width, 0, form.width].some((lap) => Math.abs(puff.x + lap - x) <= puff.r + 1),
        );
        expect(covered, String(x)).toBe(true);
      }
    }
  });
});

describe('noise and dither', () => {
  it('noise stays within 0 and 1 and repeats every 256', () => {
    const noise = createNoise(7, 16);
    for (let i = 0; i < 500; i++) {
      const [x, y] = [i * 1.7 - 300, i * 0.9 - 200];
      expect(noise(x, y)).toBeGreaterThanOrEqual(0);
      expect(noise(x, y)).toBeLessThanOrEqual(1);
      expect(noise(x + 256, y - 256)).toBe(noise(x, y));
    }
  });

  it('dither thresholds are all different within a block', () => {
    const block = Array.from({ length: 16 }, (_, i) => ditherAt(i % 4, Math.floor(i / 4)));
    expect(new Set(block).size).toBe(16);
  });
});
