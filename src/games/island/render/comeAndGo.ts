// How the small flyers (butterflies, dragonflies, birds) come and go as their hour, weather or
// season does: they fly up and away out of the picture, and back down to where they belong. They
// are never just switched off in front of you. Pure, apart from `flyer` itself.

/** How far gone each one is: 0 about its business, 1 away (out of sight). */
export interface Flyer {
  /** Null before the first look: then it is simply there, or not. */
  away: number | null;
}

/** Flying off (or back) takes this long, up to this high (map pixels: above the top of the view). */
const FLY_OFF_SECONDS = 3.5;
const OFF_HEIGHT_PX = 260;
/** It drifts this far to its own side meanwhile. */
const OFF_DRIFT_PX = 90;
/** They don't all leave at once: each one this much slower than the one before (share of the time). */
const STAGGER = 0.12;
const STAGGERED = 6;
/** A tab left alone comes back with one long frame: count no more than this of it. */
const LONGEST_FRAME_SECONDS = 0.1;

export function createFlyer(): Flyer {
  return { away: null };
}

/** One frame on for the `n`-th of them: on its way off, or back (`about`: it belongs here now). */
export function stepFlyer(
  flyer: Flyer,
  about: boolean,
  frameSeconds: number,
  n = 0,
  flySeconds = FLY_OFF_SECONDS,
): void {
  const goal = about ? 0 : 1;
  if (flyer.away === null) {
    flyer.away = goal;
    return;
  }
  const seconds = flySeconds * (1 + (n % STAGGERED) * STAGGER);
  const step = Math.min(frameSeconds, LONGEST_FRAME_SECONDS) / seconds;
  flyer.away = about ? Math.max(0, flyer.away - step) : Math.min(1, flyer.away + step);
}

export interface FlightOff {
  readonly visible: boolean;
  /** On its way: it beats its wings, above everything, and throws no shadow. */
  readonly flying: boolean;
  /** Added to where it would be (map pixels). */
  readonly dx: number;
  readonly lift: number;
}

/** Where its coming or going has taken the `n`-th of them. */
export function flightOff(flyer: Flyer, n = 0): FlightOff {
  const away = flyer.away ?? 1;
  // Slowly off the ground, then away.
  const along = away * away;
  const side = n % 2 === 0 ? 1 : -1;
  return {
    visible: away < 1,
    flying: away > 0,
    dx: side * along * OFF_DRIFT_PX,
    lift: along * OFF_HEIGHT_PX,
  };
}
