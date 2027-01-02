import { describe, expect, it } from 'vitest';
import { edgePlace, isCovered, isInView } from './edgePlace';

const SCREEN = { width: 1000, height: 600 };
const CLEAR = {
  left: 80,
  right: 40,
  top: 40,
  bottom: 40,
  topRight: { width: 300, height: 150 },
  bottomRight: { width: 200, height: 180 },
};
const place = (x: number, y: number): ReturnType<typeof edgePlace> =>
  edgePlace({ x, y }, SCREEN, CLEAR);

describe('the marker for somebody out of view', () => {
  it('stands at the edge, the way they are, pointing at them', () => {
    expect(place(-500, 300)).toEqual({ x: 80, y: 300, angle: 180 });
    expect(place(3000, 300)).toEqual({ x: 960, y: 300, angle: 0 });
    expect(place(500, 2000)).toEqual({ x: 500, y: 560, angle: 90 });
    expect(place(500, -900)).toEqual({ x: 500, y: 40, angle: -90 });
  });

  it('steps in below the notes for somebody hidden behind them', () => {
    const behind = { x: 800, y: 90 };
    expect(isCovered(behind, SCREEN, CLEAR)).toBe(true);
    expect(isCovered({ x: 800, y: 200 }, SCREEN, CLEAR)).toBe(false);
    expect(place(behind.x, behind.y)).toEqual({ x: 800, y: 150, angle: -90 });
  });

  it('keeps clear of the clock and the buttons in the corners', () => {
    expect(place(3000, -900)).toMatchObject({ x: 960, y: 150 });
    expect(place(1600, -900)).toMatchObject({ x: 700, y: 40 });
    expect(place(3000, 1300)).toMatchObject({ x: 960, y: 420 });
    for (let degrees = 0; degrees < 360; degrees += 5) {
      const way = (degrees * Math.PI) / 180;
      const { x, y } = place(500 + Math.cos(way) * 4000, 300 + Math.sin(way) * 4000);
      expect(isInView({ x, y }, SCREEN, 40), String(degrees)).toBe(true);
      expect(x > 700 && y < 150, String(degrees)).toBe(false);
      expect(x > 800 && y > 420, String(degrees)).toBe(false);
    }
  });
});
