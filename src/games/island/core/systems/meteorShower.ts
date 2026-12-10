// Meteor shower nights: every few nights the sky puts on a show, shooting stars far more often
// than usual (in the views from the lookout and the lighthouse, and reflected on the water), and
// the notice board says so. Pure: the night comes from the day number, the hours from the time.
import type { IslandConfig } from '../config';

export type MeteorShowerSettings = IslandConfig['meteorShower'];

/** Whether the night that starts on the evening of `day` has a meteor shower. */
export function meteorShowerNight(day: number, settings: MeteorShowerSettings): boolean {
  const every = Math.max(1, settings.everyDays);
  return (((day - settings.offsetDays) % every) + every) % every === 0;
}

/**
 * Whether a shower is on now: from its evening hour to midnight on its day, and from midnight to
 * its morning hour on the day after (the same night).
 */
export function meteorShowerNow(
  day: number,
  time: number,
  settings: MeteorShowerSettings,
): boolean {
  const [from, to] = settings.hours;
  if (time >= from) return meteorShowerNight(day, settings);
  if (time < to) return meteorShowerNight(day - 1, settings);
  return false;
}

/** How often shooting stars come: during a shower, `showerEvery`; otherwise as usual. */
export function shootingStarEvery(
  usual: number,
  showerEvery: number,
  day: number,
  time: number,
  settings: MeteorShowerSettings,
): number {
  return meteorShowerNow(day, time, settings) ? showerEvery : usual;
}
