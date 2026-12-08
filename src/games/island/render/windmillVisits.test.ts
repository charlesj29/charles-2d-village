import { describe, expect, it } from 'vitest';
import { CAP_BIRD, capBirdAt, capBirdCycle, FLOUR_PUFF, flourPuffAt } from './windmillVisits';

describe('the bird on the windmill cap', () => {
  it('flies in, sits on its perch a while, flies off, then stays away', () => {
    const arriving = capBirdAt(0.01);
    expect(arriving?.pose).toMatch(/^wings/);
    expect(Math.abs(arriving?.dx ?? 0)).toBeGreaterThan(10);
    const sitting = capBirdAt(CAP_BIRD.flight + 1);
    expect(sitting).toMatchObject({ dx: 0, dy: 0 });
    expect(['stand', 'blink']).toContain(sitting?.pose);
    const leaving = capBirdAt(CAP_BIRD.flight + CAP_BIRD.sits + CAP_BIRD.flight * 0.8);
    expect(leaving?.pose).toMatch(/^wings/);
    expect(capBirdAt(CAP_BIRD.flight * 2 + CAP_BIRD.sits + 1)).toBeNull();
    expect(capBirdAt(CAP_BIRD.cycle - 0.1)).toBeNull();
  });

  it('lands where it flew in, and looks the other way now and then', () => {
    expect(capBirdAt(CAP_BIRD.flight - 0.001)).toMatchObject({ dx: 0, dy: 0 });
    const facings = new Set<string>();
    for (let t = CAP_BIRD.flight; t < CAP_BIRD.flight + CAP_BIRD.sits; t += 0.5) {
      facings.add(capBirdAt(t)?.facing ?? '');
    }
    expect([...facings].sort()).toEqual(['left', 'right']);
  });

  it('counts its visits', () => {
    expect(capBirdCycle(0)).toBe(0);
    expect(capBirdCycle(CAP_BIRD.cycle + 1)).toBe(1);
  });
});

describe('flour at the windmill door', () => {
  it('puffs out, rising and growing, then a pause', () => {
    const start = flourPuffAt(0.01, 0);
    const later = flourPuffAt(FLOUR_PUFF.life * 0.9, 0);
    expect(start).toMatchObject({ dy: 0, size: 0 });
    expect(later?.dy).toBeLessThan(-3);
    expect(later?.size).toBe(2);
    expect(flourPuffAt(FLOUR_PUFF.life + 0.1, 0)).toBeNull();
  });

  it('the two puffs take turns, drifting either way', () => {
    expect(flourPuffAt(FLOUR_PUFF.every / 2 + 0.1, 1)).not.toBeNull();
    const one = flourPuffAt(FLOUR_PUFF.life * 0.9, 0)?.dx ?? 0;
    const next = flourPuffAt(FLOUR_PUFF.every + FLOUR_PUFF.life * 0.9, 0)?.dx ?? 0;
    expect(Math.sign(one)).toBe(-Math.sign(next));
  });
});
