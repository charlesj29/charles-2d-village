// Where each New Year firework goes (render/NewYearFireworks): which spot over the lake it goes up
// from, how high it bursts, its colour, and where its reflection lies on the water. Pure: the n-th
// firework of the evening always goes the same way.
import type { TilePoint } from '@/shared/engine/grid';

/** How high a firework bursts over its spot (map pixels). */
export const BURST_HEIGHT = { min: 36, max: 64 } as const;
/** A little to either side of its spot (map pixels), so they don't all go up in a line. */
const SPREAD_PX = 6;
/** The reflection is squashed to half (seen at a slant on the water): every other row. */
export const REFLECTION_SQUASH = 0.5;

export interface Burst {
  /** Map pixels: across, the water under it, and the burst's middle. */
  readonly x: number;
  readonly water: number;
  readonly y: number;
  readonly height: number;
  readonly colour: number;
  /** The middle of its reflection on the water. */
  readonly mirrorY: number;
}

/** Small whole-number hash: a firework's spot, height and colour. */
const hash = (n: number): number => {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 15;
  return Math.imul(h, 2246822519) >>> 0;
};

/** The n-th firework over the lake (null without a spot to go up from). */
export function burstPlace(
  n: number,
  sky: readonly TilePoint[],
  colours: number,
  tileSizePx: number,
): Burst | null {
  const h = hash(n);
  const spot = sky[h % Math.max(1, sky.length)];
  if (!spot) return null;
  const x = Math.round((spot.x + 0.5) * tileSizePx + ((h >>> 8) % (SPREAD_PX * 2 + 1)) - SPREAD_PX);
  const water = Math.round((spot.y + 0.5) * tileSizePx);
  const height = BURST_HEIGHT.min + ((h >>> 16) % (BURST_HEIGHT.max - BURST_HEIGHT.min + 1));
  return {
    x,
    water,
    y: water - height,
    height,
    colour: (h >>> 4) % Math.max(1, colours),
    mirrorY: water + Math.round(height * REFLECTION_SQUASH),
  };
}

/** How far below the water point a reflection reaches, for a burst this many pixels across. */
export function reflectionReachPx(burst: Burst, burstSizePx: number): number {
  return burst.mirrorY - burst.water + Math.ceil((burstSizePx / 2) * REFLECTION_SQUASH);
}
