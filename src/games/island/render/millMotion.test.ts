import { describe, expect, it } from 'vitest';
import { MILL } from '../core/world/millRoom';
import { flourPuffAt, moteAt, mouseUp, ropeDip, sackDrop } from './millMotion';

const TILE = 16;
const times = Array.from({ length: 400 }, (_, i) => i * 0.1);

describe('inside the mill', () => {
  it('has the rope go down with your hand and come back up', () => {
    expect(ropeDip(0)).toBe(0);
    expect(Math.max(...times.map((t) => ropeDip(t / 10)))).toBeGreaterThan(3);
    expect(ropeDip(2)).toBe(0);
  });

  it('sets the sacks down, and leaves them there', () => {
    expect(sackDrop(0)).toBeGreaterThan(5);
    expect(sackDrop(1)).toBe(0);
    expect(sackDrop(Infinity)).toBe(0);
  });

  it('has the mouse out some of the time, and in some of it', () => {
    const out = times.filter(mouseUp).length / times.length;
    expect(out).toBeGreaterThan(0.2);
    expect(out).toBeLessThan(0.6);
  });

  it('keeps the dust in the room, a whole pixel at a time', () => {
    const width = (MILL.rows[0]?.length ?? 0) * TILE;
    for (const t of times) {
      for (let i = 0; i < 14; i++) {
        const { x, y } = moteAt(t, i, true);
        expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
        expect(x).toBeGreaterThan(TILE);
        expect(x).toBeLessThan(width - TILE);
      }
      expect([0, 1, 2]).toContain(flourPuffAt(t, 1).size);
    }
  });
});
