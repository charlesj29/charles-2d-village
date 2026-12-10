// Distant thunder in a summer storm. Some summer showers turn stormy; while one rains hard, now
// and then lightning flickers far off (the scene lightens for a moment) and its rumble rolls in a
// second or few later. Pure: the fixed step counts the time down, the dice are thunder's own, and
// the render and the sound read `flashAge` and count `rumbles`.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';

type ThunderSettings = IslandConfig['thunder'];

export interface Thunder {
  /** This shower is a storm (decided as it starts). */
  stormy: boolean;
  /** It was raining last step (to see a shower start). */
  wasRaining: boolean;
  /** Seconds until the next flash (counting while the storm rains hard enough). */
  untilFlash: number;
  /** Seconds since the last flash (large: none for a long while). */
  flashAge: number;
  /** Seconds until the last flash's rumble arrives (null: none on its way), and how loud. */
  rumbleIn: number | null;
  loudness: number;
  /** Rumbles heard so far (the sound plays one each time this goes up). */
  rumbles: number;
}

/** Long ago: no flash showing. */
const NO_FLASH = 1e6;

export function createThunder(): Thunder {
  return {
    stormy: false,
    wasRaining: false,
    untilFlash: 0,
    flashAge: NO_FLASH,
    rumbleIn: null,
    loudness: 0,
    rumbles: 0,
  };
}

/**
 * One fixed step. `raining` and `intensity` are the weather's; `summer`: whether it is summer (only
 * a summer shower can be a storm).
 */
export function updateThunder(
  thunder: Thunder,
  raining: boolean,
  intensity: number,
  summer: boolean,
  rng: Rng,
  stepSeconds: number,
  settings: ThunderSettings,
): void {
  if (raining && !thunder.wasRaining) {
    thunder.stormy = summer && rng.chance(settings.stormChance);
    thunder.untilFlash = rng.range(settings.firstAfterSeconds.min, settings.firstAfterSeconds.max);
  }
  thunder.wasRaining = raining;
  thunder.flashAge = Math.min(NO_FLASH, thunder.flashAge + stepSeconds);
  if (thunder.rumbleIn !== null) {
    thunder.rumbleIn -= stepSeconds;
    if (thunder.rumbleIn <= 0) {
      thunder.rumbleIn = null;
      thunder.rumbles += 1;
    }
  }
  // (Summer can end mid-shower: the storm goes with it.)
  const storming = thunder.stormy && summer && raining && intensity >= settings.stormFrom;
  if (!storming) return;
  thunder.untilFlash -= stepSeconds;
  if (thunder.untilFlash > 0) return;
  thunder.untilFlash = rng.range(settings.everySeconds.min, settings.everySeconds.max);
  thunder.flashAge = 0;
  thunder.rumbleIn = rng.range(settings.rumbleAfterSeconds.min, settings.rumbleAfterSeconds.max);
  thunder.loudness = rng.range(settings.loudness.min, settings.loudness.max);
}

/**
 * How bright the flash is now (0..1): a flicker of two quick pulses, the second a little brighter,
 * then gone.
 */
export function flashLight(flashAge: number, settings: ThunderSettings): number {
  const t = flashAge / settings.flashSeconds;
  if (t < 0 || t >= 1) return 0;
  const pulse = (at: number, width: number, height: number): number =>
    Math.max(0, 1 - Math.abs(t - at) / width) * height;
  return Math.min(1, pulse(0.08, 0.08, 0.7) + pulse(0.36, 0.14, 1) + pulse(0.7, 0.3, 0.25));
}
