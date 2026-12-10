import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { dragonflyPose } from './dragonflyMotion';

const settings = ISLAND_CONFIG.dragonflies;
const TILE = 16;
const spot = { x: 10, y: 8 };
const centre = { x: 10.5 * TILE, y: 8.5 * TILE };

describe('a dragonfly', () => {
  it('keeps round its spot, at its height', () => {
    for (let s = 0; s < 120; s += 0.07) {
      const pose = dragonflyPose(spot, 1, s, settings, TILE);
      expect(Math.abs(pose.x - centre.x)).toBeLessThanOrEqual(settings.rangePx + 0.001);
      expect(Math.abs(pose.groundY - centre.y)).toBeLessThanOrEqual(settings.rangePx + 0.001);
      expect(pose.lift).toBeGreaterThanOrEqual(settings.heightPx - 1.001);
      expect(pose.lift).toBeLessThanOrEqual(settings.heightPx + 1.001);
    }
  });

  it('hovers still, then darts somewhere else, facing the way it went', () => {
    const cycle = settings.hoverSeconds + settings.dartSeconds;
    const a = dragonflyPose(spot, 0, 0.1, settings, TILE);
    const b = dragonflyPose(spot, 0, 0.1 + settings.hoverSeconds * 0.5, settings, TILE);
    expect(b.x).toBeCloseTo(a.x, 6);
    let moved = 0;
    for (let k = 1; k < 20; k++) {
      const before = dragonflyPose(
        spot,
        0,
        k * cycle - settings.dartSeconds - 0.01,
        settings,
        TILE,
      );
      const after = dragonflyPose(spot, 0, k * cycle + 0.01, settings, TILE);
      if (Math.hypot(after.x - before.x, after.groundY - before.groundY) > 2) moved++;
      if (Math.abs(after.x - before.x) > 1) {
        expect(after.facing).toBe(after.x > before.x ? 'right' : 'left');
      }
    }
    expect(moved).toBeGreaterThan(15);
  });
});
