// Leaves big and small for the indoor jungle: one leaf at any slant with its light side and its midrib, and
// the fronds and trailing stems the ferns and pots are made of.
import { setPixel, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import type { Ramp } from './palette';
import { lit } from './roomTones';

export interface LeafShape {
  /** Where its stalk joins it, and where its tip is. */
  readonly from: readonly [x: number, y: number];
  readonly to: readonly [x: number, y: number];
  /** Half as wide as this at its broadest. */
  readonly broad: number;
}

/** One leaf: broad below the middle, pointed at the tip, light along its upper side, a pale midrib. */
export function leaf(
  c: PixelCanvas,
  { from, to, broad }: LeafShape,
  tones: Pick<Ramp, 'dark' | 'base' | 'light' | 'highlight'>,
): void {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  // (The side that faces up catches the light.)
  const up = ux >= 0 ? -1 : 1;
  const reach = Math.ceil(length + broad);
  for (let y = Math.floor(from[1]) - reach; y <= from[1] + reach; y++) {
    for (let x = Math.floor(from[0]) - reach; x <= from[0] + reach; x++) {
      if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
      const [px, py] = [x - from[0], y - from[1]];
      const along = (px * ux + py * uy) / length;
      if (along < -0.02 || along > 1.02) continue;
      const aside = (px * -uy + py * ux) * up;
      const half =
        broad * Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, along)), 0.7)) + 0.35;
      if (Math.abs(aside) > half) continue;
      const tone: Rgba =
        Math.abs(aside) < 0.5 && broad > 1.6 && along < 0.85
          ? tones.highlight
          : aside > 0
            ? tones.light
            : aside < -half * 0.6
              ? tones.dark
              : tones.base;
      setPixel(c, x, y, tone);
    }
  }
}

/** A fern's frond: a bending stem with little leaves down both sides, shorter towards its tip. */
export function frond(
  c: PixelCanvas,
  [x0, y0]: readonly [number, number],
  reachX: number,
  lift: number,
  drop: number,
  tones: Ramp,
): void {
  const steps = Math.max(8, Math.abs(reachX) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + reachX * t);
    const y = Math.round(y0 - lift * Math.sin(Math.PI * t * 0.9) + drop * t * t);
    const size = Math.round(2.4 * (1 - t) + 0.6);
    for (let d = -size; d <= size; d++) {
      if (y + d < 0 || y + d >= c.height || x < 0 || x >= c.width || (i + d) % 2 !== 0) continue;
      setPixel(c, x, y + d, d < 0 ? tones.light : d === 0 ? tones.base : tones.dark);
    }
    if (x >= 0 && x < c.width && y >= 0 && y < c.height) setPixel(c, x, y, lit(tones.base, 0.85));
  }
}
