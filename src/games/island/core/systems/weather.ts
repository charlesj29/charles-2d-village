// The weather is a roll of the dice, again and again: every few seconds, if it
// is dry there is a small chance that rain starts, and if it rains a chance that
// it stops. No schedule and no memory: it may rain at any moment, for any length,
// soon again or not for a long time, or be raining already on arrival. The rain
// itself comes on and dies away slowly. Pure: the fixed step advances it, and the
// dice are the weather's own rng (a new one every visit).
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';

export interface Weather {
  /** Raining now (the shower's intensity follows this slowly). */
  raining: boolean;
  /** Seconds until the next roll. */
  timeLeft: number;
  /** 0 (dry) .. 1 (full rain), easing in and out over `fadeSeconds`. */
  intensity: number;
  /** Seconds since the last shower stopped (`NO_RAIN_YET` until the first one has). */
  sinceRain: number;
}

/** What `sinceRain` says before any shower: long enough ago that nothing is wet. */
export const NO_RAIN_YET = Number.MAX_SAFE_INTEGER;

type WeatherSettings = IslandConfig['weather'];

/** The first roll: raining already, or dry. */
export function createWeather(rng: Rng, settings: WeatherSettings): Weather {
  const raining = rng.chance(settings.rainingOnArrival);
  return {
    raining,
    timeLeft: settings.rollEverySeconds,
    intensity: raining ? 1 : 0,
    sinceRain: raining ? 0 : NO_RAIN_YET,
  };
}

export function updateWeather(
  weather: Weather,
  rng: Rng,
  stepSeconds: number,
  settings: WeatherSettings,
): void {
  weather.timeLeft -= stepSeconds;
  if (weather.timeLeft <= 0) {
    weather.timeLeft += settings.rollEverySeconds;
    if (rng.chance(weather.raining ? settings.stopChance : settings.startChance)) {
      weather.raining = !weather.raining;
    }
  }
  // Counting from when the shower stops (until then, and before any shower, it stays put).
  if (weather.raining) weather.sinceRain = 0;
  else if (weather.sinceRain !== NO_RAIN_YET) weather.sinceRain += stepSeconds;
  const step = stepSeconds / settings.fadeSeconds;
  weather.intensity = weather.raining
    ? Math.min(1, weather.intensity + step)
    : Math.max(0, weather.intensity - step);
}

/** Daylight dimmed towards the rain's grey by the shower's intensity. */
export function rainyTint(
  tint: readonly [number, number, number],
  intensity: number,
  settings: WeatherSettings,
): [number, number, number] {
  const k = Math.max(0, Math.min(1, intensity));
  const [r, g, b] = settings.rainTint;
  return [tint[0] * (1 + (r - 1) * k), tint[1] * (1 + (g - 1) * k), tint[2] * (1 + (b - 1) * k)];
}
