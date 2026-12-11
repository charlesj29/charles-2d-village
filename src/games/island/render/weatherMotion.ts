// How the weather moves on screen, by the Accessibility panel's "reduce motion". Pure.
import type { IslandConfig } from '../core/config';

export interface WeatherMotion {
  /** Rain and snow fall (and blow, and sway) at this share of their speed. */
  readonly fall: number;
  /** This share of the drops, flakes and lake rings. */
  readonly density: number;
  /** A lightning flash lights the scene by this share of its strength (0: none). */
  readonly flash: number;
}

const FULL: WeatherMotion = { fall: 1, density: 1, flash: 1 };

export function weatherMotion(
  reduceMotion: boolean,
  settings: IslandConfig['accessibility'],
): WeatherMotion {
  if (!reduceMotion) return FULL;
  return { fall: settings.calmFallFactor, density: settings.calmDensityFactor, flash: 0 };
}
