// The northern lights: on some winter nights (every few, from the island's day count) green and
// violet curtains ripple across the sky in the views from the lookout and the lighthouse, and the
// notice board says so. Pure: the night comes from the day number and the season, the brightness
// from the time (fading in after its evening hour and out before its morning one).
import type { IslandConfig } from '../config';
import { seasonNow, seasonShown, type Season } from './seasons';

export type AuroraSettings = Pick<IslandConfig, 'aurora' | 'seasons'>;

/** Whether the night that starts on the evening of `day` has the northern lights. */
export function auroraNight(day: number, seasonStart: Season, settings: AuroraSettings): boolean {
  const { everyDays, offsetDays, hours } = settings.aurora;
  const every = Math.max(1, everyDays);
  if ((((day - offsetDays) % every) + every) % every !== 0) return false;
  // Winter as it looks that evening (not once spring has blended in).
  return seasonShown(seasonNow(day, hours[0], seasonStart, settings.seasons)) === 'winter';
}

/**
 * How bright the lights are now (0..1): from the evening hour to midnight on their day, and on to
 * the morning hour after (the same night), fading in and out over `fade` of a day.
 */
export function auroraAmount(
  day: number,
  time: number,
  seasonStart: Season,
  settings: AuroraSettings,
): number {
  const [from, to] = settings.aurora.hours;
  const t = time - Math.floor(time);
  let night: number;
  let since: number;
  let left: number;
  if (t >= from) {
    night = day;
    since = t - from;
    left = 1 - t + to;
  } else if (t < to) {
    night = day - 1;
    since = 1 - from + t;
    left = to - t;
  } else return 0;
  if (!auroraNight(night, seasonStart, settings)) return 0;
  const fade = Math.max(settings.aurora.fade, 1e-6);
  return Math.min(1, Math.min(since, left) / fade);
}
