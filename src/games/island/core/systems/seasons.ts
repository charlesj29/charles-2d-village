// The seasons: spring, summer, autumn and winter in turn, each lasting a few island days. The
// island starts in the season the visitor's calendar says (handed in from outside: core never
// reads the clock), then moves on. Near the end of a season the next one blends in over a day,
// so the island never changes all at once. Pure.
import type { IslandConfig } from '../config';

// (The calendar's own season is shared with the site's loading screen and tab icon.)
export { calendarSeason } from '@/shared/engine/calendar';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

type SeasonSettings = IslandConfig['seasons'];

export interface SeasonNow {
  readonly season: Season;
  /** The season after it, and how far it has blended in (0: not at all, 1: fully). */
  readonly next: Season;
  readonly blend: number;
}

/** The season after this one. */
export function seasonAfter(season: Season): Season {
  return SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length] ?? 'spring';
}

/**
 * The season on an island day (counted from the arrival, which starts in `start`) at a time of
 * day, and how far the next one has blended in (over the season's last `blendDays`).
 */
export function seasonNow(
  day: number,
  timeOfDay: number,
  start: Season,
  settings: SeasonSettings,
): SeasonNow {
  const length = Math.max(1, settings.lengthDays);
  const passed = Math.floor(Math.max(0, day) / length);
  const season = SEASONS[(SEASONS.indexOf(start) + passed) % SEASONS.length] ?? start;
  const next = seasonAfter(season);
  const into = (Math.max(0, day) % length) + (timeOfDay - Math.floor(timeOfDay));
  const blendDays = Math.min(length, Math.max(0, settings.blendDays));
  const blend =
    blendDays > 0 ? Math.min(1, Math.max(0, (into - (length - blendDays)) / blendDays)) : 0;
  return { season, next, blend };
}

/** The season as it looks now: the next one once it has blended in more than half way. */
export function seasonShown(now: SeasonNow): Season {
  return now.blend > 0.5 ? now.next : now.season;
}

/** In winter what falls is snow, not rain (no puddles, no frogs, a hush instead of patter). */
export function snowsInstead(now: SeasonNow): boolean {
  return seasonShown(now) === 'winter';
}

/** What drifts on the breeze: spring petals, summer leaves, more autumn leaves; in winter none. */
export type Drift = 'petals' | 'leaves' | 'autumnLeaves' | 'none';

const DRIFTS: Readonly<Record<Season, Drift>> = {
  spring: 'petals',
  summer: 'leaves',
  autumn: 'autumnLeaves',
  winter: 'none',
};

export function driftOf(now: SeasonNow): Drift {
  return DRIFTS[seasonShown(now)];
}

/** Who is about in a season (and how the hot spring steams in the cold). */
export interface SeasonLife {
  /** Butterflies by day and fireflies at night: spring and summer. */
  readonly butterflies: boolean;
  readonly fireflies: boolean;
  /** Dragonflies over the lake on summer days. */
  readonly dragonflies: boolean;
  /** Crickets sing on summer and autumn nights. */
  readonly crickets: boolean;
  /** The share of the little birds about (fewer in winter), for their song too. */
  readonly birds: number;
  /** The hot spring's steam, as a share of its usual (thicker in the cold). */
  readonly steam: number;
}

const LIFE: Readonly<Record<Season, SeasonLife>> = {
  spring: {
    butterflies: true,
    fireflies: true,
    dragonflies: false,
    crickets: false,
    birds: 1,
    steam: 1,
  },
  summer: {
    butterflies: true,
    fireflies: true,
    dragonflies: true,
    crickets: true,
    birds: 1,
    steam: 1,
  },
  autumn: {
    butterflies: false,
    fireflies: false,
    dragonflies: false,
    crickets: true,
    birds: 1,
    steam: 1.2,
  },
  winter: {
    butterflies: false,
    fireflies: false,
    dragonflies: false,
    crickets: false,
    birds: 0.5,
    steam: 1.6,
  },
};

export function seasonLife(now: SeasonNow): SeasonLife {
  return LIFE[seasonShown(now)];
}

/** How far a season is in (0..1): fully while it lasts, blending in as it comes and out as it goes. */
export function seasonAmount(now: SeasonNow, season: Season): number {
  if (now.season === season) return now.next === season ? 1 : 1 - now.blend;
  return now.next === season ? now.blend : 0;
}

/** How wintry it is (0..1): fully in winter, blending in as winter comes and out as it goes. */
export function winterAmount(now: SeasonNow): number {
  return seasonAmount(now, 'winter');
}

/** How much warmer red than blue a light is when it counts as the low sun's (dawn, gold, dusk). */
const LOW_SUN = 0.2;
/** Over snow a low sun glows rosy rather than yellow: this much of its missing blue comes back. */
const ROSY = 0.35;

/**
 * The light outdoors made colder by winter (`winterLight`, in as far as winter is); but the low sun
 * of dawn, the golden hour and dusk stays warm, and turns the snow a soft pink.
 */
export function winterTint(
  tint: readonly [number, number, number],
  wintry: number,
  winterLight: readonly [number, number, number],
): [number, number, number] {
  const k = Math.max(0, Math.min(1, wintry));
  const warmth = Math.max(0, tint[0] - tint[2]);
  const cold = k * (1 - Math.min(1, warmth / LOW_SUN));
  const towards = (i: 0 | 1 | 2): number => tint[i] * (1 + (winterLight[i] - 1) * cold);
  return [towards(0), towards(1), towards(2) + warmth * ROSY * k];
}
