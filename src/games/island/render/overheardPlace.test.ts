import { describe, expect, it } from 'vitest';
import { placeWords } from './overheardPlace';

const SCREEN = { width: 390, height: 844 };
const BUBBLE = { width: 200, height: 60 };

describe('where the overheard words go', () => {
  it('over the head of whoever speaks, the tail pointing at them', () => {
    const place = placeWords({ x: 200, y: 400 }, BUBBLE, SCREEN);
    expect(place).toMatchObject({ left: 100, tail: 100 });
    expect(place?.top).toBeLessThan(400 - BUBBLE.height);
  });

  it('stays on the screen at its edges, the tail still at the speaker', () => {
    const place = placeWords({ x: 30, y: 20 }, BUBBLE, SCREEN);
    expect(place).toEqual({ left: 8, top: 8, tail: 22 });
    const right = placeWords({ x: 380, y: 400 }, BUBBLE, SCREEN);
    expect((right?.left ?? 0) + BUBBLE.width).toBeLessThanOrEqual(SCREEN.width);
  });

  it('nowhere when they are out of sight', () => {
    expect(placeWords({ x: -5, y: 400 }, BUBBLE, SCREEN)).toBeNull();
    expect(placeWords({ x: 100, y: 900 }, BUBBLE, SCREEN)).toBeNull();
  });
});
