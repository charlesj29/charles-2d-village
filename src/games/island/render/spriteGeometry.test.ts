import { describe, expect, it } from 'vitest';
import { createIslandAtlas } from '../assets/islandSprites';
import { KITCHEN_KEYS } from '../assets/paintKitchen';
import { leftOfFrame } from './spriteGeometry';

describe('the left of a frame', () => {
  const frame = createIslandAtlas().frame(KITCHEN_KEYS.sunbeam);

  it('shows its first pixels, each as wide as before', () => {
    const cut = leftOfFrame(frame, 14);
    expect(cut.width).toBe(14);
    expect(cut.u0).toBe(frame.u0);
    expect((cut.u1 - cut.u0) / 14).toBeCloseTo((frame.u1 - frame.u0) / frame.width, 9);
  });

  it('is never wider than the frame', () => {
    expect(leftOfFrame(frame, 99)).toEqual(frame);
  });
});
