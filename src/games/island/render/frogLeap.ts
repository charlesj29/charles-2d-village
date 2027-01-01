// A frog's leap between its place on the shore and the lake: an arc over the edge, a small splash
// where it goes in (or comes out), nothing of it seen in between. Pure.
import { smallSplash, type Splash } from './fishLeap';
import { gone, type Shy, type ShyTiming } from './shyAway';

/**
 * It leaps while you are still a few steps off: even at a run nobody gets to where it sat before
 * it is over the water.
 */
export const FROG_SHY: ShyTiming = {
  startleTiles: 2.8,
  calmTiles: 4,
  moveSeconds: 0.45,
  awaySeconds: 5,
};
/** How high the leap goes (map pixels). */
const LEAP_PX = 10;

interface Point {
  readonly x: number;
  readonly y: number;
}

export interface FrogLeap {
  /** Where it is over the ground or water, and how high (map pixels); null: under water. */
  readonly frog: (Point & { readonly lift: number }) | null;
  readonly splash: Splash | null;
}

export function frogLeap(shy: Shy, shore: Point, water: Point): FrogLeap {
  const p = gone(shy, FROG_SHY);
  const since = shy.mode === 'away' || shy.mode === 'returning' ? shy.seconds : -1;
  return {
    frog:
      p >= 1
        ? null
        : {
            x: shore.x + (water.x - shore.x) * p,
            y: shore.y + (water.y - shore.y) * p,
            lift: Math.sin(p * Math.PI) * LEAP_PX,
          },
    splash: smallSplash(since, water.x, water.y),
  };
}
