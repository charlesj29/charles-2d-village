import { describe, expect, it, vi } from 'vitest';
import { perWorld } from './perWorld';

describe('what is worked out once per world', () => {
  it('is kept for the same world, and worked out again for another', () => {
    const work = vi.fn((world: { readonly size: number }) => [world.size]);
    const sizes = perWorld(work);
    const island = { size: 96 };
    expect(sizes(island)).toBe(sizes(island));
    expect(work).toHaveBeenCalledTimes(1);
    expect(sizes({ size: 96 })).toEqual([96]);
    expect(work).toHaveBeenCalledTimes(2);
  });

  it('keeps "nothing" too (an island without a brook)', () => {
    const work = vi.fn(() => null);
    const nothing = perWorld(work);
    const island = {};
    expect(nothing(island)).toBeNull();
    expect(nothing(island)).toBeNull();
    expect(work).toHaveBeenCalledTimes(1);
  });
});
