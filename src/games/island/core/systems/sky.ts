// Looking up from the lookout: how far the view has faded to the sky,
// and what is up there. Positions are fractions of the view (0..1, y down), so
// the painter can draw them at any size. Pure: the same time gives the same sky.
import { mulberry32, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Player, TopView } from '../entities/player';

type Settings = IslandConfig['stargazing'];
type Rgb = readonly [r: number, g: number, b: number];

export interface SkyState {
  /** 0: the island; 1: only the sky. */
  amount: number;
  /** Seconds up there. */
  topSeconds: number;
  /** Which view it is (kept while it fades away again after coming down). */
  view: TopView;
}

/** One step: after a moment on top the view fades up to the sky; coming down, back to the island. */
export function updateSky(
  sky: SkyState,
  player: Player,
  stepSeconds: number,
  settings: Settings,
): void {
  if (player.sitting?.climb?.onTop !== true) {
    sky.topSeconds = 0;
    sky.amount = Math.max(0, sky.amount - stepSeconds / settings.fadeOutSeconds);
    return;
  }
  sky.view = player.sitting.climb.view;
  sky.topSeconds += stepSeconds;
  if (sky.topSeconds < settings.lookSeconds) return;
  sky.amount = Math.min(1, sky.amount + stepSeconds / settings.fadeInSeconds);
}

// ── Colours through the day ──────────────────────────────────────────────────

/** The sky overhead at a time of day: its colour at the top and bottom of the view, stars, cloud. */
export interface SkyLook {
  readonly top: Rgb;
  readonly bottom: Rgb;
  /** The clouds' lit tops and shaded undersides. */
  readonly cloud: Rgb;
  readonly cloudShade: Rgb;
  /** How bright the stars are (0..1), and how much the clouds show. */
  readonly stars: number;
  readonly clouds: number;
}

interface SkyKey extends SkyLook {
  readonly time: number;
}

// prettier-ignore
const NIGHT: SkyLook = { top: [9, 12, 38], bottom: [30, 38, 92], cloud: [58, 66, 122], cloudShade: [40, 46, 96], stars: 1, clouds: 0 };
// prettier-ignore
const FIRST_LIGHT: SkyLook = { top: [58, 54, 120], bottom: [206, 122, 150], cloud: [226, 150, 170], cloudShade: [150, 98, 150], stars: 0.35, clouds: 0.6 };
// prettier-ignore
const SUNRISE: SkyLook = { top: [116, 142, 204], bottom: [255, 190, 140], cloud: [255, 226, 200], cloudShade: [236, 160, 150], stars: 0, clouds: 1 };
// prettier-ignore
const DAY: SkyLook = { top: [78, 156, 232], bottom: [160, 212, 248], cloud: [255, 255, 255], cloudShade: [206, 222, 242], stars: 0, clouds: 1 };
// prettier-ignore
const SUNSET: SkyLook = { top: [112, 96, 176], bottom: [255, 152, 98], cloud: [255, 200, 150], cloudShade: [222, 112, 120], stars: 0, clouds: 1 };
// prettier-ignore
const AFTERGLOW: SkyLook = { top: [40, 40, 100], bottom: [150, 84, 136], cloud: [160, 100, 150], cloudShade: [92, 66, 126], stars: 0.45, clouds: 0.6 };

const KEYS: readonly SkyKey[] = [
  { time: 0, ...NIGHT },
  { time: 0.19, ...NIGHT },
  { time: 0.225, ...FIRST_LIGHT },
  { time: 0.26, ...SUNRISE },
  { time: 0.32, ...DAY },
  { time: 0.69, ...DAY },
  { time: 0.76, ...SUNSET },
  { time: 0.81, ...AFTERGLOW },
  { time: 0.86, ...NIGHT },
  { time: 1, ...NIGHT },
];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Grey all over in full rain, darker at night. */
// prettier-ignore
const RAIN_DAY: SkyLook = { top: [112, 128, 148], bottom: [152, 166, 182], cloud: [176, 188, 200], cloudShade: [134, 148, 166], stars: 0, clouds: 1 };
// prettier-ignore
const RAIN_NIGHT: SkyLook = { top: [22, 26, 48], bottom: [40, 46, 76], cloud: [54, 60, 92], cloudShade: [36, 42, 70], stars: 0, clouds: 1 };

function blend(a: SkyLook, b: SkyLook, t: number): SkyLook {
  return {
    top: mix(a.top, b.top, t),
    bottom: mix(a.bottom, b.bottom, t),
    cloud: mix(a.cloud, b.cloud, t),
    cloudShade: mix(a.cloudShade, b.cloudShade, t),
    stars: lerp(a.stars, b.stars, t),
    clouds: lerp(a.clouds, b.clouds, t),
  };
}

/** The sky at a time of day (0..1), greyed by rain (0..1). */
export function skyLook(time: number, rain: number): SkyLook {
  const t = time - Math.floor(time);
  let look: SkyLook = NIGHT;
  for (let i = 1; i < KEYS.length; i++) {
    const from = KEYS[i - 1];
    const to = KEYS[i];
    if (!from || !to || t > to.time) continue;
    look = blend(from, to, (t - from.time) / (to.time - from.time));
    break;
  }
  if (rain <= 0) return look;
  return blend(look, blend(RAIN_DAY, RAIN_NIGHT, look.stars), Math.min(1, rain));
}

// ── Stars ────────────────────────────────────────────────────────────────────

export interface Star {
  readonly x: number;
  readonly y: number;
  /** 0: faint, 1: clear, 2: bright (a little cross). */
  readonly size: 0 | 1 | 2;
  /** 0: white, 1: bluish, 2: golden. */
  readonly hue: 0 | 1 | 2;
  readonly phase: number;
}

export function createStars(rng: Rng, count: number): Star[] {
  return Array.from({ length: count }, (): Star => {
    const s = rng.next();
    const h = rng.next();
    return {
      x: rng.next(),
      y: rng.next(),
      size: s < 0.62 ? 0 : s < 0.94 ? 1 : 2,
      hue: h < 0.6 ? 0 : h < 0.85 ? 1 : 2,
      phase: rng.next(),
    };
  });
}

/** How bright a star is now (0..1): a slow twinkle, each at its own moment. */
export function twinkle(star: Star, seconds: number, periodSeconds: number): number {
  return 0.65 + 0.35 * Math.sin((seconds / periodSeconds + star.phase) * Math.PI * 2);
}

// ── Constellations: the island's own, joined up one after another ────────────

export interface Constellation {
  readonly name: string;
  /** Its stars in a box (0..1), and which are joined. */
  readonly stars: readonly (readonly [x: number, y: number])[];
  readonly lines: readonly (readonly [from: number, to: number])[];
  /** Where the box sits in the view (its middle), and how big it is (of the view's short side). */
  readonly at: readonly [x: number, y: number];
  readonly size: number;
}

// prettier-ignore
export const CONSTELLATIONS: readonly Constellation[] = [
  { name: 'The Cat', at: [0.27, 0.36], size: 0.36,
    stars: [[0.1, 0.1], [0.28, 0.3], [0.52, 0.3], [0.7, 0.1], [0.74, 0.5], [0.4, 0.75], [0.06, 0.5], [0.95, 0.9]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [4, 7]] },
  { name: 'The Fishing Rod', at: [0.72, 0.4], size: 0.4,
    stars: [[0, 1], [0.3, 0.62], [0.62, 0.22], [0.9, 0.05], [0.94, 0.45], [0.94, 0.8]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  { name: 'The Cottage', at: [0.5, 0.34], size: 0.34,
    stars: [[0.1, 0.5], [0.5, 0.05], [0.9, 0.5], [0.9, 1], [0.1, 1], [0.5, 1], [0.5, 0.72]],
    lines: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 5], [5, 4], [4, 0], [5, 6]] },
  { name: 'The Llama', at: [0.3, 0.5], size: 0.4,
    stars: [[0.05, 0.22], [0.22, 0.05], [0.28, 0.25], [0.3, 0.55], [0.8, 0.5], [0.95, 0.62], [0.8, 1], [0.34, 1]],
    lines: [[0, 1], [1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7]] },
  { name: 'The Rooster', at: [0.7, 0.32], size: 0.34,
    stars: [[0.02, 0.35], [0.2, 0.2], [0.3, 0.02], [0.4, 0.5], [0.75, 0.45], [0.98, 0.08], [0.6, 0.8], [0.6, 1]],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [3, 6], [4, 6], [6, 7]] },
];

export interface ShownConstellation {
  readonly constellation: Constellation;
  /** How many of its lines are drawn (a fraction: the last one is part way). */
  readonly drawn: number;
  /** 0..1: fading in and out. */
  readonly opacity: number;
}

/** A stretch of plain sky first, then the constellations in turn (0..1 of each turn). */
const DRAW_FROM = 0.2;
const DRAW_UNTIL = 0.55;
const FADE = 0.1;

/** Which constellation shows `seconds` after reaching the top (null: just the stars). */
export function constellationAt(seconds: number, everySeconds: number): ShownConstellation | null {
  const turn = Math.floor(seconds / everySeconds);
  const t = seconds / everySeconds - turn;
  const constellation = CONSTELLATIONS[turn % CONSTELLATIONS.length];
  if (!constellation || seconds < 0 || t < DRAW_FROM) return null;
  const opacity = Math.min(1, (t - DRAW_FROM) / FADE, (1 - t) / FADE);
  const k = Math.min(1, (t - DRAW_FROM) / (DRAW_UNTIL - DRAW_FROM));
  return { constellation, drawn: k * constellation.lines.length, opacity };
}

// ── Shooting stars ───────────────────────────────────────────────────────────

export interface ShootingStar {
  readonly x: number;
  readonly y: number;
  /** The way it flies (its whole flight, as a fraction of the view). */
  readonly dx: number;
  readonly dy: number;
  /** 0..1 of its flight. */
  readonly progress: number;
}

/** The shooting star crossing now, if any: one every so often, each its own way. */
export function shootingStarAt(seconds: number, settings: Settings): ShootingStar | null {
  const every = settings.shootingStarEverySeconds;
  const slot = Math.floor(seconds / every);
  const random = mulberry32(slot * 7919 + 13);
  const start = slot * every + random() * (every - settings.shootingStarSeconds);
  const progress = (seconds - start) / settings.shootingStarSeconds;
  if (progress < 0 || progress > 1) return null;
  const left = random() < 0.5;
  return {
    x: 0.15 + random() * 0.7,
    y: 0.05 + random() * 0.4,
    dx: (left ? -1 : 1) * (0.25 + random() * 0.15),
    dy: 0.15 + random() * 0.15,
    progress,
  };
}

// ── Clouds ───────────────────────────────────────────────────────────────────

export interface SkyCloud {
  /** Its middle: runs from before the left edge to past the right one, then round again. */
  readonly x: number;
  readonly y: number;
  readonly shape: number;
}

/** Clouds (and, in the rain, more of them) drifting slowly across. */
export function cloudsAt(seconds: number, settings: Settings): SkyCloud[] {
  return Array.from({ length: settings.clouds }, (_, i) => {
    const random = mulberry32(i * 101 + 7);
    const speed = (0.7 + random() * 0.6) / settings.cloudCrossSeconds;
    const along = random() + seconds * speed;
    // Spread down the view, so they don't all pile up in one band.
    return {
      x: (along - Math.floor(along)) * 1.6 - 0.3,
      y: ((i + 0.2 + random() * 0.6) / settings.clouds) * 0.9,
      shape: i,
    };
  });
}
