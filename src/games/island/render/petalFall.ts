// One petal's way down from a tree of the blossom lane, over and over, from the clock alone: loose
// from somewhere in the crown, down to the ground a little downwind, swinging as it goes. Pure.

/** Where in the crown they come loose, and how far downwind they land (px). */
const CROWN_HALF_WIDTH = 12;
const FROM_UP = { low: 18, high: 30 } as const;
const DOWNWIND_PX = 18;
const SWING_PX = 3;
const SWINGS = 2.5;
/** It turns over this many times on the way. */
const FLIPS = 10;

export interface Fall {
  /** From the trunk's foot: across, and how high up (px). */
  readonly dx: number;
  readonly up: number;
  readonly flip: 0 | 1;
  /** Pink or pale. */
  readonly colour: 0 | 1;
}

/** A number 0..1 from a seed's bits. */
const part = (seed: number, shift: number): number => ((seed >>> shift) & 0xff) / 0xff;

export function fallAt(seconds: number, seed: number, fallSeconds: number): Fall {
  // (Each its own pace and start, so a lane never drops them in step.)
  const period = fallSeconds * (0.8 + 0.4 * part(seed, 0));
  const turns = seconds / period + part(seed, 8);
  const round = Math.floor(turns);
  const t = turns - round;
  // Somewhere else in the crown each time round.
  const place = part(Math.imul(seed ^ round, 0x9e3779b1) >>> 0, 16);
  const from = FROM_UP.low + (FROM_UP.high - FROM_UP.low) * part(seed, 16);
  return {
    dx:
      (place * 2 - 1) * CROWN_HALF_WIDTH -
      DOWNWIND_PX * t +
      Math.sin(t * Math.PI * 2 * SWINGS) * SWING_PX,
    up: from * (1 - t),
    flip: Math.floor(t * FLIPS) % 2 === 0 ? 0 : 1,
    colour: (round & 1) === 0 ? 0 : 1,
  };
}
