import { describe, expect, it } from 'vitest';
import { curveLine, evenLine, headingOn, ovalLine, pointOn } from './rinkPaths';

const square = evenLine(
  [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 4 },
    { x: 0, y: 4 },
    { x: 0, y: 0 },
  ],
  true,
);

describe('lines to skate along', () => {
  it('are evenly spaced', () => {
    expect(square.length).toBe(16);
    expect(square.spacing).toBe(1);
    expect(square.points).toHaveLength(16);
  });

  it('go round and round a loop', () => {
    expect(pointOn(square, 1, true)).toEqual({ x: 1, y: 0 });
    expect(pointOn(square, 15, true)).toEqual({ x: 0, y: 1 });
    expect(pointOn(square, 17, true)).toEqual({ x: 1, y: 0 });
    expect(pointOn(square, -1, true)).toEqual({ x: 0, y: 1 });
  });

  it('stop at the ends of an open line', () => {
    const line = evenLine(
      [
        { x: 0, y: 0 },
        { x: 6, y: 0 },
      ],
      false,
    );
    expect(pointOn(line, 99, false)).toEqual({ x: 6, y: 0 });
    expect(pointOn(line, -5, false)).toEqual({ x: 0, y: 0 });
  });

  it('know which way a loop runs', () => {
    const oval = ovalLine(0, 0, 40, 20);
    expect(oval.length).toBeGreaterThan(190);
    const heading = headingOn(oval, 0);
    // (Starting at the right-hand end, it runs down the screen: y grows downwards.)
    expect(heading.x).toBeCloseTo(0, 1);
    expect(heading.y).toBeCloseTo(1, 1);
  });

  it('curve gently from one end to the other, leaving and arriving the given ways', () => {
    const curve = curveLine({ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 40, y: 20 }, { x: 40, y: 40 });
    expect(curve.points[0]).toEqual({ x: 0, y: 0 });
    const end = curve.points.at(-1);
    expect(end?.x).toBeCloseTo(40);
    expect(end?.y).toBeCloseTo(40);
    const second = curve.points[1];
    expect(second?.y ?? 1).toBeLessThan(0.1);
    // Every step the same length (within a hair): a skater along it never lurches.
    for (let i = 1; i < curve.points.length; i++) {
      const a = curve.points[i - 1];
      const b = curve.points[i];
      if (!a || !b) continue;
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(curve.spacing, 1);
    }
  });
});
