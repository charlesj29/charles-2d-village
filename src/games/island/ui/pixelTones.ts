// Shared by the painters of the sky views: dither, a tile of smooth noise, and mixing colours.
import { mulberry32 } from '@/shared/engine/random';
import type { Rgb } from './pixelPaint';

/** Classic 4×4 ordered dither, 0..15. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The dither's threshold (0..1) at a pixel. */
export const ditherAt = (x: number, y: number): number =>
  ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const NOISE_SIZE = 256;
const MASK = NOISE_SIZE - 1;

/** Smooth noise (0..1) that repeats every 256, with lumps about `cell` (a power of two) across. */
export function createNoise(seed: number, cell: number): (x: number, y: number) => number {
  const random = mulberry32(seed);
  const across = NOISE_SIZE / cell;
  const knots = Float32Array.from({ length: across * across }, () => random());
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const knot = (x: number, y: number): number =>
    knots[(y & (across - 1)) * across + (x & (across - 1))] ?? 0;
  const tile = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  for (let y = 0; y < NOISE_SIZE; y++) {
    for (let x = 0; x < NOISE_SIZE; x++) {
      const [kx, ky] = [Math.floor(x / cell), Math.floor(y / cell)];
      const [tx, ty] = [ease(x / cell - kx), ease(y / cell - ky)];
      const top = knot(kx, ky) * (1 - tx) + knot(kx + 1, ky) * tx;
      const bottom = knot(kx, ky + 1) * (1 - tx) + knot(kx + 1, ky + 1) * tx;
      tile[y * NOISE_SIZE + x] = top * (1 - ty) + bottom * ty;
    }
  }
  return (x, y) => tile[(Math.floor(y) & MASK) * NOISE_SIZE + (Math.floor(x) & MASK)] ?? 0;
}
