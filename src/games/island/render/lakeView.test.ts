import { describe, expect, it } from 'vitest';
import { PANE } from '../assets/paintLakeView';
import { lakeViewAt, sailAt, sailIsOut } from './lakeView';

describe('the view from the window upstairs', () => {
  it('is the plain lake at noon, the sunset at six, the night at midnight, the ice in winter', () => {
    expect(lakeViewAt(0.5, 0, 0)).toEqual({ ice: 0, dusk: 0, night: 0, rain: 0, wet_night: 0 });
    expect(lakeViewAt(0.75, 0, 0)).toMatchObject({ dusk: 1, night: 0 });
    expect(lakeViewAt(0, 0, 0).night).toBe(1);
    expect(lakeViewAt(0.95, 0, 0).night).toBe(1);
    expect(lakeViewAt(0.5, 1, 0).ice).toBe(1);
  });

  it('has no sunset and no moon in the rain', () => {
    expect(lakeViewAt(0.5, 0, 1)).toMatchObject({ rain: 1, wet_night: 0 });
    expect(lakeViewAt(0.75, 0, 1)).toMatchObject({ rain: 1, dusk: 0 });
    expect(lakeViewAt(0.95, 0, 1).wet_night).toBe(1);
  });

  it('never jumps from one minute to the next', () => {
    const MINUTE = 1 / 1440;
    for (let time = 0; time < 1; time += MINUTE) {
      const [a, b] = [lakeViewAt(time, 0, 0), lakeViewAt(time + MINUTE, 0, 0)];
      // (Under the full night the colours may change as they like.)
      if (a.night < 1 || b.night < 1) expect(Math.abs(a.dusk - b.dusk)).toBeLessThan(0.05);
      expect(Math.abs(a.night - b.night)).toBeLessThan(0.05);
    }
  });
});

describe('the little sail', () => {
  it('stays on the glass, and moves a pixel at a time', () => {
    for (let s = 0; s < 240; s += 0.1) {
      const { x } = sailAt(s);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + 7).toBeLessThanOrEqual(PANE.width);
      expect(Math.abs(sailAt(s + 0.1).x - x)).toBeLessThanOrEqual(1);
    }
  });

  it('is in by dark, while there is ice, and in the rain', () => {
    expect(sailIsOut(lakeViewAt(0.5, 0, 0))).toBe(true);
    expect(sailIsOut(lakeViewAt(0.9, 0, 0))).toBe(false);
    expect(sailIsOut(lakeViewAt(0.5, 1, 0))).toBe(false);
    expect(sailIsOut(lakeViewAt(0.5, 0, 1))).toBe(false);
  });
});
