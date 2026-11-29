import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { windStrength } from './breeze';
import { DROP_LEANS, dropAt, dropLean, type RainDrop, type RainView } from './rainPattern';

const VIEW: RainView = { left: 300, top: 200, width: 400, height: 260 };
const DROPS: RainDrop[] = Array.from({ length: 60 }, (_, i) => ({
  fx: (i * 0.618) % 1,
  fy: (i * 0.382) % 1,
  speed: 0.8 + ((i * 0.13) % 0.4),
}));

describe('the rain in the world', () => {
  it.each([
    [1, 0],
    [0, -3],
    [37, 12],
    [-120, 64],
  ])('stays where it is when the camera moves (%i, %i)', (dx, dy) => {
    const moved = { ...VIEW, left: VIEW.left + dx, top: VIEW.top + dy };
    let same = 0;
    for (const drop of DROPS) {
      const a = dropAt(drop, 1234.5, 77.7, VIEW);
      const b = dropAt(drop, 1234.5, 77.7, moved);
      // The same place, or a whole screenful on (it left on one side, another came in).
      for (const [from, to, period] of [
        [a.x, b.x, VIEW.width],
        [a.y, b.y, VIEW.height],
      ] as const) {
        const screens = (to - from) / period;
        expect(Math.abs(screens - Math.round(screens))).toBeLessThan(1e-6);
      }
      if (Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6) same++;
    }
    if (Math.abs(dx) < 40) expect(same).toBeGreaterThan(DROPS.length * 0.75);
  });

  it('always fills the view', () => {
    for (const drop of DROPS) {
      const { x, y } = dropAt(drop, 98765, 4321, VIEW);
      expect(x >= VIEW.left && x < VIEW.left + VIEW.width).toBe(true);
      expect(y >= VIEW.top && y < VIEW.top + VIEW.height).toBe(true);
    }
  });

  it('falls, and is blown left', () => {
    const drop: RainDrop = { fx: 0.5, fy: 0.5, speed: 1 };
    const a = dropAt(drop, 0, 0, { ...VIEW, left: 0, top: 0 });
    const b = dropAt(drop, 10, 4, { ...VIEW, left: 0, top: 0 });
    expect(b.y - a.y).toBeCloseTo(10);
    expect(b.x - a.x).toBeCloseTo(-4);
  });

  it('slants with the wind: most in a shower by day, less in the calm of the night', () => {
    const { windPx, fallSpeedPx } = ISLAND_CONFIG.weather;
    const lean = (night: number): number =>
      dropLean(windPx * windStrength(1, night, ISLAND_CONFIG.breeze), fallSpeedPx, 8);
    expect(lean(0)).toBeGreaterThan(lean(1));
    expect(dropLean(0, 200, 8)).toBe(0);
    expect(dropLean(1e6, 200, 8)).toBe(DROP_LEANS - 1);
  });
});
