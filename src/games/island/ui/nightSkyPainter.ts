// What shines in the sky views: the sun, the moon with its phases, the stars, the constellations joined
// up one after another, and the shooting stars.
import { ISLAND_CONFIG } from '../core/config';
import { shootingStarEvery } from '../core/systems/meteorShower';
import {
  constellationAt,
  shootingStarAt,
  twinkle,
  type SkyLook,
  type Star,
} from '../core/systems/sky';
import type { SkyBody } from '../core/systems/skyBodies';
import { css, disc, type Context, type Rgb } from './pixelPaint';
import { ditherAt, mixRgb } from './pixelTones';

const WHITE: Rgb = [255, 255, 255];
const STAR_HUES: readonly Rgb[] = [WHITE, [176, 206, 255], [255, 222, 168]];
const LINE: Rgb = [168, 196, 255];
const MOON: Rgb = [255, 246, 216];
const MOON_MID: Rgb = [240, 226, 186];
const MOON_SEA: Rgb = [212, 196, 164];
const SUN_HIGH: Rgb = [255, 250, 222];
const SUN_LOW: Rgb = [255, 214, 120];

export function paintStars(
  g: Context,
  stars: readonly Star[],
  bright: number,
  seconds: number,
  width: number,
  height: number,
): void {
  stars.forEach((star, i) => {
    const x = Math.floor(star.x * width);
    const y = Math.floor(star.y * height);
    // (Dimmer in the haze towards the horizon.)
    const clear = Math.min(1, (1 - star.y) * 3.5);
    const light = bright * clear * twinkle(star, seconds, ISLAND_CONFIG.stargazing.twinkleSeconds);
    const hue = STAR_HUES[star.hue] ?? MOON;
    g.fillStyle = css(mixRgb(hue, WHITE, star.size / 2), light * (star.size === 0 ? 0.6 : 1));
    g.fillRect(x, y, 1, 1);
    if (star.size < 2) return;
    // Now and then a really bright one, with longer rays.
    const rays = i % 3 === 0 ? 3 : 1;
    for (let k = 1; k <= rays; k++) {
      g.fillStyle = css(hue, (light * 0.62) / k);
      for (const [dx, dy] of [
        [-k, 0],
        [k, 0],
        [0, -k],
        [0, k],
      ] as const) {
        g.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  });
}

/** Light round a body, in rings of dither that thin out. */
function halo(
  g: Context,
  x: number,
  y: number,
  from: number,
  to: number,
  c: Rgb,
  strength: number,
): void {
  for (let dy = -to; dy <= to; dy++) {
    for (let dx = -to; dx <= to; dx++) {
      const d = Math.hypot(dx, dy);
      if (d < from || d > to) continue;
      const light = (1 - (d - from) / (to - from)) ** 2 * strength;
      const step = Math.floor(light * 8 + ditherAt(x + dx, y + dy)) / 8;
      if (step <= 0) continue;
      g.fillStyle = css(c, step);
      g.fillRect(x + dx, y + dy, 1, 1);
    }
  }
}

const SUN_R = 9;

/** The sun: small and white high up, bigger and golden low over the sea. */
export function paintSun(
  g: Context,
  sun: SkyBody,
  clear: number,
  width: number,
  skyHeight: number,
): void {
  if (clear <= 0.02) return;
  const [x, y] = [Math.round(sun.x * width), Math.round(sun.y * skyHeight)];
  const r = SUN_R + Math.round(sun.low * 6);
  const colour = mixRgb(SUN_HIGH, SUN_LOW, sun.low);
  halo(g, x, y, r, r + 14, mixRgb(colour, WHITE, 0.3), 0.5 * clear);
  g.fillStyle = css(mixRgb(colour, [255, 168, 88], 0.35 * sun.low), clear);
  disc(g, x, y, r);
  g.fillStyle = css(colour, clear);
  disc(g, x, y - 1, r - 1);
  g.fillStyle = css(mixRgb(colour, WHITE, 0.6), clear);
  disc(g, x - 1, y - 2, r - 4);
}

const MOON_R = 13;
/** Its dark plains and craters: [across, down, radius]. */
const MOON_MARKS = [
  [-5, -4, 3.4],
  [-1, -6, 2.1],
  [4, -2, 2.9],
  [-6, 2, 2.4],
  [2, 5, 3.3],
  [7, 4, 1.2],
  [-2, 8, 1.2],
] as const;
/** A full round of phases takes this many nights. */
const PHASES = 5;

/** The moon, in its halo; its shadow moves on night by night. */
export function paintMoon(
  g: Context,
  look: SkyLook,
  day: number,
  clear: number,
  { x, y }: { readonly x: number; readonly y: number },
): void {
  if (clear <= 0.02) return;
  halo(g, x, y, MOON_R, MOON_R + 22, mixRgb(MOON, [140, 160, 240], 0.45), 0.34 * clear);
  const phase = (day % PHASES) / PHASES;
  const dark = mixRgb(look.top, [70, 78, 130], 0.3);
  for (let dy = -MOON_R; dy <= MOON_R; dy++) {
    const half = Math.sqrt((MOON_R + 0.3) ** 2 - dy * dy);
    for (let dx = -Math.floor(half); dx <= Math.floor(half); dx++) {
      const dither = ditherAt(x + dx, y + dy);
      // The shadow's edge is a curve from pole to pole.
      const edge = half * (1 - phase * 2);
      const inShadow = phase > 0 && dx + (dither - 0.5) * 2 > edge;
      const marked = MOON_MARKS.some(([mx, my, r]) => Math.hypot(dx - mx, dy - my) < r);
      const round = Math.hypot(dx + 3, dy + 3) / MOON_R + (dither - 0.5) * 0.25;
      let colour = round > 0.98 ? MOON_MID : MOON;
      if (marked) colour = round > 0.98 ? mixRgb(MOON_SEA, [150, 140, 150], 0.25) : MOON_SEA;
      if (inShadow) colour = mixRgb(dark, colour, 0.08);
      g.fillStyle = css(colour, clear);
      g.fillRect(x + dx, y + dy, 1, 1);
    }
  }
}

/** Part of a straight line, pixel by pixel, dotted (so it stays light). */
function dottedLine(
  g: Context,
  from: readonly [number, number],
  to: readonly [number, number],
  share: number,
): void {
  const steps = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1])));
  for (let i = 3; i < Math.min(steps * share, steps - 2); i++) {
    if (i % 3 === 2) continue;
    const t = i / steps;
    g.fillRect(
      Math.round(from[0] + (to[0] - from[0]) * t),
      Math.round(from[1] + (to[1] - from[1]) * t),
      1,
      1,
    );
  }
}

export function paintConstellation(
  g: Context,
  bright: number,
  topSeconds: number,
  width: number,
  height: number,
): void {
  const shown = constellationAt(topSeconds, ISLAND_CONFIG.stargazing.constellationSeconds);
  if (!shown) return;
  const { constellation, drawn, opacity } = shown;
  const size = constellation.size * Math.min(width, height) * 1.25;
  const place = (i: number): readonly [number, number] => {
    const star = constellation.stars[i] ?? [0, 0];
    return [
      Math.round(constellation.at[0] * width + (star[0] - 0.5) * size),
      Math.round(constellation.at[1] * height + (star[1] - 0.5) * size),
    ];
  };
  g.fillStyle = css(LINE, 0.8 * opacity * bright);
  constellation.lines.forEach(([from, to], i) => {
    const share = Math.max(0, Math.min(1, drawn - i));
    if (share > 0) dottedLine(g, place(from), place(to), share);
  });
  constellation.stars.forEach((_, i) => {
    const [x, y] = place(i);
    g.fillStyle = css(LINE, 0.22 * opacity * bright);
    disc(g, x, y, 3);
    g.fillStyle = css(STAR_HUES[1] ?? LINE, 0.7 * opacity * bright);
    g.fillRect(x - 2, y, 5, 1);
    g.fillRect(x, y - 2, 1, 5);
    g.fillStyle = css(WHITE, opacity * bright);
    g.fillRect(x - 1, y, 3, 1);
    g.fillRect(x, y - 1, 1, 3);
  });
}

/** The trail's length, in steps back along the flight. */
const TRAIL_STEPS = 40;

export function paintShootingStar(
  g: Context,
  bright: number,
  scene: { readonly day: number; readonly time: number; readonly seconds: number },
  width: number,
  height: number,
): void {
  // On a meteor shower night they come thick and fast.
  const { stargazing, meteorShower } = ISLAND_CONFIG;
  const every = shootingStarEvery(
    stargazing.shootingStarEverySeconds,
    meteorShower.skyEverySeconds,
    scene.day,
    scene.time,
    meteorShower,
  );
  const star = shootingStarAt(scene.seconds, { ...stargazing, shootingStarEverySeconds: every });
  if (!star) return;
  const fade = Math.min(1, (1 - star.progress) * 3) * bright;
  for (let i = TRAIL_STEPS; i >= 0; i--) {
    const t = star.progress - i * 0.009;
    if (t < 0) continue;
    const left = 1 - i / TRAIL_STEPS;
    g.fillStyle = css(mixRgb([132, 170, 255], [255, 250, 224], left), fade * left ** 1.4);
    const x = Math.round((star.x + star.dx * t) * width);
    const y = Math.round((star.y + star.dy * t) * height);
    const size = i < 4 ? 2 : 1;
    g.fillRect(x, y, size, size);
  }
}
