import { describe, expect, it } from 'vitest';
import { skyLook } from './sky';
import { moonAt, sunAt } from './skyBodies';

describe('the sun and the moon over the sea', () => {
  it('the sun is up by day and the moon by night', () => {
    expect(sunAt(0.5)).not.toBeNull();
    expect(moonAt(0.5)).toBeNull();
    expect(sunAt(0)).toBeNull();
    expect(moonAt(0)).not.toBeNull();
  });

  it('there is always one of them, and the moon whenever it is dark', () => {
    for (let i = 0; i < 1000; i++) {
      const time = i / 1000;
      expect(sunAt(time) ?? moonAt(time), String(time)).not.toBeNull();
      if (skyLook(time, 0).stars > 0.5) expect(moonAt(time), String(time)).not.toBeNull();
    }
  });

  it('the sun rises on the left, stands high at noon and sets on the right, from under the horizon', () => {
    const [rise, noon, set] = [sunAt(0.226), sunAt(0.5), sunAt(0.789)];
    if (!rise || !noon || !set) throw new Error('no sun');
    expect(rise.x).toBeLessThan(0.2);
    expect(set.x).toBeGreaterThan(0.8);
    expect(rise.y).toBeGreaterThan(1);
    expect(set.y).toBeGreaterThan(1);
    expect(noon.y).toBeLessThan(0.3);
    expect([rise.low, noon.low, set.low]).toEqual([1, 0, 1]);
  });

  it('the moon moves smoothly through midnight', () => {
    const [before, after] = [moonAt(0.9999), moonAt(0)];
    expect(after?.x).toBeCloseTo(before?.x ?? 0, 2);
    expect(after?.y).toBeCloseTo(before?.y ?? 0, 2);
  });
});
