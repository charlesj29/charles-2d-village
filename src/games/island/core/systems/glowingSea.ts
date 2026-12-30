// Glowing seas: on some summer nights the waves along the shore glow a soft blue (tiny living lights
// in the water), rain or shine. Pure: which nights comes from the season's day, how bright from the time.
import type { IslandConfig } from '../config';
import { nightAmount } from './nightHours';
import { seasonNow, type Season } from './seasons';

export type GlowingSeaSettings = Pick<IslandConfig, 'glowingSea' | 'seasons'>;

/** Whether the sea glows on the night that starts on the evening of `day`. */
export function glowingSeaNight(
  day: number,
  seasonStart: Season,
  { glowingSea, seasons }: GlowingSeaSettings,
): boolean {
  if (day < 0) return false;
  const seasonDay = (day % Math.max(1, seasons.lengthDays)) + 1;
  return (
    glowingSea.seasonDays.includes(seasonDay) &&
    seasonNow(day, 0, seasonStart, seasons).season === glowingSea.season
  );
}

/** How brightly it glows now (0..1). */
export function glowingSeaAmount(
  day: number,
  time: number,
  seasonStart: Season,
  settings: GlowingSeaSettings,
): number {
  const { hours, fade } = settings.glowingSea;
  return nightAmount(day, time, hours, fade, (night) =>
    glowingSeaNight(night, seasonStart, settings),
  );
}
