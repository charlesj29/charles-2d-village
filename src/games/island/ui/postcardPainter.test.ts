import { describe, expect, it } from 'vitest';
import { postcardLayout } from './postcardPainter';

describe('the postcard layout', () => {
  it.each([
    [1800, 1520],
    [780, 1688],
    [400, 300],
  ])('frames a %ix%i picture, with room for the writing and the stamp', (width, height) => {
    const card = postcardLayout(width, height);
    expect(card.width).toBe(width + card.margin * 2);
    expect(card.stripTop).toBe(card.margin + height);
    expect(card.height).toBeGreaterThan(card.stripTop + card.titleSize + card.lineSize);
    // The stamp sits in the strip, inside the margin on the right.
    expect(card.stamp.y).toBeGreaterThanOrEqual(card.stripTop);
    expect(card.stamp.y + card.stamp.size).toBeLessThanOrEqual(card.height);
    expect(card.stamp.x + card.stamp.size).toBe(card.width - card.margin);
    // Big enough to read on a phone picture too.
    expect(card.addressSize).toBeGreaterThanOrEqual(8);
  });
});
