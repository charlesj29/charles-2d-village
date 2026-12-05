// Which tune the time of day calls for: a soft piano at dawn, the island tune by day (and the
// evening), a slow guitar through the night. (A festival evening by the plaza has its own: see
// `festiveMusicPlays`.) Pure.
import type { IslandConfig } from '../config';
import { duringTimes } from './dayNight';

export type TuneOfDay = 'dawn' | 'day' | 'night';

export function tuneOfDay(time: number, settings: IslandConfig['tunes']): TuneOfDay {
  if (duringTimes(time, settings.dawn)) return 'dawn';
  if (duringTimes(time, settings.night)) return 'night';
  return 'day';
}
