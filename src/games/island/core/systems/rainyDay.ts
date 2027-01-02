// What villagers do when it rains: their work, as the clock says, in a raincoat or
// under a roof. The keeper fetches water, sweeps and walks about in a raincoat;
// the baker keeps to the stall, under its awning; the night owl carries on in a
// raincoat, but reads at home; Old Tom sees to his animals in his oilskin (milking
// and brushing at their shelter); the postman delivers in his hood and the lumberjack
// works in his rain jacket, but they have their lunch at home. Only the morning's talk round the well and the evening gathering are called off (home,
// until it stops). Where there is an inn, whatever the rain spoils is spent there instead
// (innEvening.ts). Bedtime stays bedtime. Pure: the routine asks this instead of
// the schedule while it rains.
import type { Activity, Villager, VillagerRole } from '../entities/villager';

export interface RainSettings {
  /** Raining hard enough to seek shelter. */
  readonly raining: boolean;
  readonly hurryFactor: number;
  /** Home out of the rain: come back out only for at least this much of the day (see config). */
  readonly comeBackFor?: number;
}

export function rainyActivity(
  role: VillagerRole,
  scheduled: Activity,
  hasStall: boolean,
): Activity {
  if (scheduled === 'home' || scheduled === 'gather' || scheduled === 'mingle') return 'home';
  switch (role) {
    case 'baker':
      // Indoors at the oven, or selling, or minding the stall: dry under the awning either way.
      if (scheduled === 'bake' || scheduled === 'oven') return scheduled;
      return hasStall ? 'shelter' : 'home';
    case 'owl':
      return scheduled === 'read' ? 'home' : scheduled;
    case 'postman':
    case 'lumberjack':
      return scheduled === 'lunch' ? 'home' : scheduled;
    // (The neighbours' work is all out of doors: it can wait. The bread can't.)
    case 'mother':
    case 'father':
    case 'grandmother':
    case 'gardener':
      return scheduled === 'shop' ? 'shop' : 'home';
    // (Everybody wants a hot cup now.)
    case 'teaHost':
      return scheduled === 'shop' ? 'shop' : 'brew';
    // (The visitor has only today: they carry on under an umbrella. The merchant has an awning.)
    case 'keeper':
    case 'rancher':
    case 'visitor':
    case 'merchant':
    case 'innkeeper':
      return scheduled;
  }
}

/** How the villagers take the weather: they only change what they do once it has lasted a little. */
export interface RainSense {
  /** Raining, as far as they are concerned. */
  raining: boolean;
  /** Seconds the weather has been otherwise. */
  otherwise: number;
}

export function senseRain(
  sense: RainSense,
  rainingNow: boolean,
  stepSeconds: number,
  reactSeconds: number,
): void {
  if (rainingNow === sense.raining) {
    sense.otherwise = 0;
    return;
  }
  sense.otherwise += stepSeconds;
  if (sense.otherwise < reactSeconds) return;
  sense.raining = rainingNow;
  sense.otherwise = 0;
}

/** Out in the rain without shelter: they put on a raincoat. */
export function wearsRaincoat(villager: Villager, raining: boolean): boolean {
  return (
    raining &&
    !villager.hidden &&
    villager.activity !== 'shelter' &&
    villager.activity !== 'home' &&
    villager.activity !== 'oven' &&
    villager.activity !== 'brew' &&
    villager.activity !== 'cook' &&
    // At the stall they stand under its awning.
    !(villager.activity === 'bake' && villager.atErrand) &&
    // In the hot spring, rain is just part of the soak.
    villager.activity !== 'soak'
  );
}

/** In winter they wrap up warm whenever they are out (not while soaking in the hot spring). */
export function wearsWinterCoat(villager: Villager, winter: boolean): boolean {
  return winter && !villager.hidden && villager.activity !== 'soak';
}
