// Something that comes on some nights (northern lights, a glowing sea): how strong it is now, from its
// evening hour through midnight to its morning one, fading in and out. Pure.

/**
 * 0..1. `isNight`: whether the night that starts on the evening of a day is one of its nights;
 * `fade`: how long it takes to come and go (a share of the day).
 */
export function nightAmount(
  day: number,
  time: number,
  [from, to]: readonly [from: number, to: number],
  fade: number,
  isNight: (day: number) => boolean,
): number {
  const t = time - Math.floor(time);
  let night: number;
  let since: number;
  let left: number;
  if (t >= from) {
    night = day;
    since = t - from;
    left = 1 - t + to;
  } else if (t < to) {
    // After midnight it's the next day, but still the same night.
    night = day - 1;
    since = 1 - from + t;
    left = to - t;
  } else return 0;
  if (!isNight(night)) return 0;
  return Math.min(1, Math.min(since, left) / Math.max(fade, 1e-6));
}
