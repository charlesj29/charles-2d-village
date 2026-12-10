// The kid's kite, flown on dry afternoons: which side of the kid it flies (downwind, picked as it
// goes up), how high it is (climbing as it's let out, coming down as it's reeled in) and how long
// the kid stands holding it before strolling on. Pure.
import { duringTimes } from './dayNight';

export interface Kite {
  side: 'left' | 'right';
  /** 0 on the ground (in the kid's hands) .. 1 all the way up. */
  height: number;
  /** Seconds left standing still, holding the string, before strolling on a little. */
  hold: number;
}

export function createKite(): Kite {
  return { side: 'right', height: 0, hold: 0 };
}

/** Is it kite weather: the afternoon hours, and dry? */
export function kiteWeather(
  time: number,
  dry: boolean,
  hours: readonly [from: number, to: number],
): boolean {
  return dry && duringTimes(time, hours);
}

/** Up while it's flown, down otherwise, a full climb taking `riseSeconds`. */
export function riseKite(
  kite: Kite,
  flying: boolean,
  stepSeconds: number,
  riseSeconds: number,
): void {
  const change = stepSeconds / Math.max(riseSeconds, stepSeconds);
  kite.height = Math.min(1, Math.max(0, kite.height + (flying ? change : -change)));
}
