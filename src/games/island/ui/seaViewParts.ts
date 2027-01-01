// What is out over the sea in the sky views: faraway islands in the haze, a sailing boat crossing with
// a light at its masthead, and gulls by day.
import { mulberry32 } from '@/shared/engine/random';
import type { SkyLook } from '../core/systems/sky';
import { css, type Context, type Rgb } from './pixelPaint';
import { mixRgb } from './pixelTones';

const LAMP: Rgb = [255, 206, 120];

/** An island on the horizon: where (a share of the view), how wide (art px), its humps, its haze. */
interface FarIsland {
  readonly x: number;
  readonly width: number;
  readonly humps: readonly (readonly [at: number, wide: number, tall: number])[];
  readonly haze: number;
  /** A window alight after dark, this far along. */
  readonly window: number | null;
}
const FAR_ISLANDS: readonly FarIsland[] = [
  {
    x: 0.86,
    width: 74,
    humps: [
      [0.3, 0.3, 7],
      [0.55, 0.26, 11],
      [0.8, 0.2, 5],
    ],
    haze: 0.72,
    window: null,
  },
  {
    x: 0.13,
    width: 50,
    humps: [
      [0.36, 0.34, 8],
      [0.72, 0.24, 5],
    ],
    haze: 0.5,
    window: 0.66,
  },
];

export function paintFarIslands(g: Context, look: SkyLook, horizon: number, width: number): void {
  const land: Rgb = mixRgb(mixRgb([38, 84, 92], look.top, 0.45), look.middle, 0.4);
  for (const { x, width: wide, humps, haze, window } of FAR_ISLANDS) {
    const left = Math.round(x * width - wide / 2);
    const side = mixRgb(land, look.bottom, haze);
    const lit = mixRgb(side, look.cloud, 0.28);
    const heightAt = (i: number): number => {
      let tall = 1.4;
      for (const [at, reach, up] of humps) {
        const off = (i / wide - at) / reach;
        tall = Math.max(tall, up * (1 - off * off) + Math.sin(i * 1.9) * 0.5);
      }
      return Math.round(tall * Math.min(1, i / 6, (wide - i) / 6));
    };
    for (let i = 0; i < wide; i++) {
      const tall = heightAt(i);
      if (tall <= 0) continue;
      g.fillStyle = css(side);
      g.fillRect(left + i, horizon - tall, 1, tall);
      // The side towards the light, along its tops.
      if (heightAt(i - 1) <= tall) {
        g.fillStyle = css(lit);
        g.fillRect(left + i, horizon - tall, 1, Math.max(1, Math.round(tall / 4)));
      }
    }
    if (window === null || look.stars < 0.3) continue;
    g.fillStyle = css(LAMP, look.stars);
    g.fillRect(left + Math.round(window * wide), horizon - 3, 1, 1);
    g.fillStyle = css(LAMP, look.stars * 0.35);
    g.fillRect(left + Math.round(window * wide), horizon + 1, 1, 2);
  }
}

/** The boat: `s` sail, `d` the sail's shaded half, `m` mast, `h` hull, `r` its red stripe, `p` a pennant. */
const BOAT = [
  '.........p......',
  '.........mpp....',
  '........sm......',
  '........smd.....',
  '.......ssmd.....',
  '.......ssmdd....',
  '......sssmdd....',
  '......sssmddd...',
  '.....ssssmddd...',
  '.....ssssmdddd..',
  '....sssssmdddd..',
  '...ssssssmddddd.',
  '.........m......',
  'hrrrrrrrrrrrrrrh',
  '.hhhhhhhhhhhhhh.',
  '..hhhhhhhhhhhh..',
] as const;
/** It sails this far this side of the horizon (art px). */
const BOAT_BELOW = 5;

/** A little sailing boat crossing far out; at night a light at its masthead. */
export function paintShip(
  g: Context,
  look: SkyLook,
  seconds: number,
  horizon: number,
  width: number,
  crossSeconds: number,
): void {
  const wide = BOAT[0].length;
  const x = Math.round(((seconds / crossSeconds) % 1) * (width + wide * 3) - wide * 1.5);
  const y = horizon + BOAT_BELOW - BOAT.length + Math.round(Math.sin(seconds * 1.3) * 0.6);
  // (In the light of the hour: as light as the clouds are.)
  const light = (look.cloud[0] + look.cloud[1] + look.cloud[2]) / 765;
  const dim = (c: Rgb): Rgb =>
    mixRgb([c[0] * light, c[1] * light, c[2] * light], look.middle, 0.18);
  const colours: Readonly<Record<string, Rgb>> = {
    s: mixRgb(look.cloud, dim([255, 250, 236]), 0.5),
    d: mixRgb(look.cloudShade, dim([226, 214, 214]), 0.55),
    m: dim([96, 66, 52]),
    h: dim([112, 70, 54]),
    r: dim([206, 74, 66]),
    p: dim([226, 84, 72]),
  };
  BOAT.forEach((line, row) => {
    [...line].forEach((key, column) => {
      const colour = colours[key];
      if (!colour) return;
      g.fillStyle = css(colour);
      g.fillRect(x + column, y + row, 1, 1);
      // Head down in the water, broken up by the waves.
      const under = y + BOAT.length + (BOAT.length - 1 - row);
      if ((under + Math.floor(seconds * 3)) % 3 === 0) return;
      const push = Math.round(Math.sin(under * 1.7 + seconds * 2.4));
      g.fillStyle = css(colour, 0.34);
      g.fillRect(x + column + push, under, 1, 1);
    });
  });
  if (look.stars <= 0.2) return;
  const blink = 0.7 + 0.3 * Math.sin(seconds * 2.1);
  g.fillStyle = css(LAMP, look.stars * blink);
  g.fillRect(x + 9, y, 1, 2);
  g.fillStyle = css(LAMP, look.stars * blink * 0.28);
  g.fillRect(x + 8, y - 1, 3, 4);
}

/** A gull's wings up, level and down: pixels out from its body, [across, up]. */
const WINGS = [
  [
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 3],
  ],
  [
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 0],
  ],
  [
    [1, 0],
    [2, 0],
    [3, -1],
    [4, -2],
  ],
] as const;
const FLAP = [0, 1, 2, 1] as const;

/** Gulls gliding across, flapping now and then. They stay home at night and in the rain. */
export function paintGulls(
  g: Context,
  look: SkyLook,
  seconds: number,
  rain: number,
  width: number,
  skyHeight: number,
  count: number,
): void {
  const shown = (1 - look.stars * 2) * (1 - rain * 2);
  if (shown <= 0.05) return;
  const light = mixRgb(look.cloud, [255, 255, 255], 0.4);
  for (let i = 0; i < count; i++) {
    const random = mulberry32(i * 53 + 5);
    const [lane, pace, start] = [random(), 0.008 + random() * 0.01, random()];
    const way = random() < 0.5 ? 1 : -1;
    const along = (((start + seconds * pace * way) % 1) + 1) % 1;
    const x = Math.round((along * 1.2 - 0.1) * width);
    const y = Math.round((0.3 + lane * 0.45) * skyHeight + Math.sin(seconds * 0.5 + i * 2) * 5);
    // A few beats, then a long glide.
    const beat = (seconds * 0.35 + start * 7) % 1;
    const pose = beat < 0.35 ? (FLAP[Math.floor(seconds * 7 + i) % FLAP.length] ?? 1) : 1;
    const reach = i % 3 === 0 ? 4 : 3;
    g.fillStyle = css(light, shown);
    g.fillRect(x - 1, y, 3, 1);
    (WINGS[pose] ?? WINGS[1]).slice(0, reach).forEach(([across, up], k, all) => {
      g.fillStyle = css(k === all.length - 1 ? look.cloudShade : light, shown);
      g.fillRect(x + across, y - up, 1, 1);
      g.fillRect(x - across, y - up, 1, 1);
    });
  }
}
