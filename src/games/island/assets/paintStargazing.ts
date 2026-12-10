// The lookout (88×100 over its 5×3 tiles): a wooden deck on braced posts with
// steps straight up its front, railings, a brass telescope pointing to where the
// sea is (one sprite each: left, up, right), a bench, and a lantern that glows at
// night. Built of the dock's boards and the fences' rails. Light from the top-left.
import { hashCoords } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { LOOKOUT_SPRITE, type SeaSide } from '../core/world/lookout';
import { PALETTE } from './palette';

/** The deck's floor, how thick its front edge is, and where its posts meet the ground. */
const D = { l: 4, t: 34, r: 84, b: 75 } as const;
/** The rows of the deck's floor (open to the sky: it snows over in winter, see `paintObjectSnow`). */
export const LOOKOUT_FLOOR_ROWS = { from: D.t, to: D.b } as const;
const BEAM = 5;
const GROUND = 95;
/** The steps, in the middle of the front. */
const STEPS = { l: 36, r: 52 } as const;
const RAIL_H = 12;
/** One floor board. */
const BOARD_PX = 5;

const wood = PALETTE.dock;
const post = PALETTE.bark;
const rail = PALETTE.fence;
const O = PALETTE.bark.outline;
const SHADE = PALETTE.grass.outline;
const UNDER = hexToRgba('#2c2016');
const BRASS = hexToRgba('#e0a83c');
const BRASS_LIGHT = hexToRgba('#f8d878');
const BRASS_DARK = hexToRgba('#9a6a22');
const IRON = hexToRgba('#3c3a44');

/** A squared post, lit on its left side. */
function upright(c: PixelCanvas, x: number, top: number, bottom: number, cap = true): void {
  fillRect(c, x - 1, top, 5, bottom - top + 1, O);
  fillRect(c, x, top + 1, 3, bottom - top - 1, rail.base);
  fillRect(c, x, top + 1, 1, bottom - top - 1, rail.light);
  fillRect(c, x + 2, top + 1, 1, bottom - top - 1, rail.dark);
  if (cap) {
    fillRect(c, x - 1, top - 1, 5, 1, O);
    fillRect(c, x, top, 3, 1, rail.highlight);
  }
}

/** A level rail: two pixels of wood between dark lines. */
function railAcross(c: PixelCanvas, from: number, to: number, y: number): void {
  fillRect(c, from, y - 1, to - from, 4, O);
  fillRect(c, from, y, to - from, 1, rail.light);
  fillRect(c, from, y + 1, to - from, 1, rail.base);
}

/** A rail running away from us, along the deck's side. */
function railAlong(c: PixelCanvas, x: number, from: number, to: number): void {
  fillRect(c, x - 1, from, 4, to - from, O);
  fillRect(c, x, from, 1, to - from, rail.light);
  fillRect(c, x + 1, from, 1, to - from, rail.base);
}

/** Under the deck: dark, with crossed braces between its posts. */
function under(c: PixelCanvas): void {
  // The dark under the deck, between its posts.
  const top = D.b + BEAM;
  fillRect(c, D.l + 2, top, D.r - D.l - 4, GROUND - top - 4, UNDER);
  fillRect(c, D.l + 2, GROUND - 6, D.r - D.l - 4, 4, SHADE);
  // Braces, crossed between the posts.
  const posts = [D.l + 1, D.l + 25, D.l + 51, D.r - 5];
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = (posts[i] ?? 0) + 3;
    const b = posts[i + 1] ?? 0;
    for (let x = a; x < b; x++) {
      const k = (x - a) / (b - a);
      for (const t of [k, 1 - k]) {
        const y = Math.round(top + 1 + t * (GROUND - top - 7));
        setPixel(c, x, y, post.base);
        setPixel(c, x, y + 1, post.dark);
      }
    }
  }
  for (const x of posts) {
    fillRect(c, x - 1, top - 1, 6, GROUND - top + 2, O);
    fillRect(c, x, top, 4, GROUND - top, post.base);
    fillRect(c, x, top, 1, GROUND - top, post.light);
    fillRect(c, x + 3, top, 1, GROUND - top, post.dark);
    // Tufts of grass at its foot.
    for (const dx of [-2, 0, 3, 5]) {
      setPixel(c, x + dx, GROUND, PALETTE.grass.dark);
      setPixel(c, x + dx, GROUND - 1, PALETTE.grass.light);
    }
  }
}

/** The floor: boards running front to back, and the thick beam along its front edge. */
function floor(c: PixelCanvas): void {
  fillRect(c, D.l - 1, D.t - 1, D.r - D.l + 2, D.b - D.t + BEAM + 2, O);
  // Boards, front to back, each its own tone, with butt joints and nails.
  const tones: readonly Rgba[] = [wood.light, wood.base, wood.light, wood.highlight, wood.base];
  let board = 0;
  for (let x = D.l; x < D.r; x += BOARD_PX, board++) {
    const tone = tones[board % tones.length] ?? wood.base;
    const w = BOARD_PX;
    fillRect(c, x, D.t, w, D.b - D.t, tone);
    fillRect(c, x + w - 1, D.t, 1, D.b - D.t, wood.dark);
    for (let y = D.t; y < D.b; y++) {
      // Grain.
      if (hashCoords(x, y, 7) % 9 === 0)
        setPixel(c, x + 1 + (hashCoords(y, x, 3) % 3), y, wood.base);
    }
    const joint = D.t + 8 + (hashCoords(board, 2, 4) % 18);
    fillRect(c, x, joint, w - 1, 1, wood.dark);
    setPixel(c, x + 2, joint - 2, wood.outline);
    setPixel(c, x + 2, joint + 2, wood.outline);
  }
  // The back of the floor lies in the rail's shade.
  for (let x = D.l; x < D.r; x++) {
    setPixel(c, x, D.t, wood.dark);
    if (x % 2 === 0) setPixel(c, x, D.t + 1, wood.dark);
  }
  // The front edge: a thick beam.
  fillRect(c, D.l, D.b, D.r - D.l, 1, wood.highlight);
  fillRect(c, D.l, D.b + 1, D.r - D.l, BEAM - 2, wood.base);
  fillRect(c, D.l, D.b + BEAM - 1, D.r - D.l, 1, wood.dark);
  for (let x = D.l + 3; x < D.r; x += 12) setPixel(c, x, D.b + 2, wood.outline);
}

function backRail(c: PixelCanvas): void {
  const y = D.t - RAIL_H;
  railAcross(c, D.l, D.r, y + 1);
  railAcross(c, D.l, D.r, y + 6);
  for (const x of [D.l, D.l + 25, D.l + 51]) upright(c, x, y - 1, D.t + 1);
}

function sideRail(c: PixelCanvas, x: number): void {
  railAlong(c, x, D.t - RAIL_H + 2, D.b - RAIL_H + 2);
  upright(c, x, D.t + 2, D.t + 15);
}

/** The front rail, open where the steps come up. */
function frontRail(c: PixelCanvas): void {
  const y = D.b - RAIL_H;
  for (const [from, to] of [
    [D.l, STEPS.l],
    [STEPS.r, D.r],
  ] as const) {
    railAcross(c, from, to, y + 1);
    railAcross(c, from, to, y + 6);
  }
  for (const x of [D.l, STEPS.l - 3, STEPS.r, D.r - 3]) upright(c, x, y - 1, D.b + 1);
}

/** Steps straight down the front: treads with dark risers, between two stringers. */
function frontSteps(c: PixelCanvas): void {
  const { l, r } = STEPS;
  const treads = 6;
  const tall = 4;
  const bottom = D.b + treads * tall;
  fillRect(c, l - 3, D.b, r - l + 6, bottom - D.b + 1, O);
  for (let i = 0; i < treads; i++) {
    const y = D.b + i * tall;
    fillRect(c, l, y, r - l, tall - 1, i % 2 ? wood.light : wood.highlight);
    fillRect(c, l, y, r - l, 1, wood.highlight);
    fillRect(c, l, y + tall - 2, r - l, 2, wood.outline);
  }
  for (const [x, tone] of [
    [l - 2, post.light],
    [l - 1, post.base],
    [r, post.base],
    [r + 1, post.dark],
  ] as const) {
    fillRect(c, x, D.b, 1, bottom - D.b, tone);
  }
}

/** The telescope's tripod, its feet at (x, y). */
function tripod(c: PixelCanvas, x: number, y: number): void {
  for (let i = 0; i < 11; i++) {
    const spread = Math.round(i * 0.45);
    setPixel(c, x - spread, y - 11 + i, O);
    setPixel(c, x + spread, y - 11 + i, O);
    setPixel(c, x, y - 11 + i, post.base);
  }
  fillRect(c, x - 2, y - 13, 5, 3, IRON);
}

/** A brass telescope, tilted up and out to sea: three sections, thicker towards it. */
function telescope(c: PixelCanvas, x: number, y: number, sea: SeaSide): void {
  tripod(c, x, y);
  if (sea === 'up') {
    // Pointing away from us: the eyepiece nearest, the wide end above.
    fillRect(c, x - 4, y - 28, 9, 8, O);
    fillRect(c, x - 3, y - 27, 7, 6, BRASS);
    fillRect(c, x - 3, y - 27, 1, 6, BRASS_LIGHT);
    fillRect(c, x + 3, y - 27, 1, 6, BRASS_DARK);
    fillRect(c, x - 3, y - 27, 7, 1, BRASS_DARK);
    fillRect(c, x - 3, y - 21, 7, 8, O);
    fillRect(c, x - 2, y - 20, 5, 6, BRASS);
    fillRect(c, x - 2, y - 20, 1, 6, BRASS_LIGHT);
    fillRect(c, x + 2, y - 20, 1, 6, BRASS_DARK);
    fillRect(c, x - 2, y - 14, 5, 4, O);
    fillRect(c, x - 1, y - 14, 3, 3, BRASS_DARK);
    return;
  }
  const dir = sea === 'left' ? 1 : -1;
  for (const pass of ['outline', 'brass'] as const) {
    for (let i = -10; i <= 8; i++) {
      const h = i < -4 ? 5 : i < 3 ? 4 : 2;
      const top = y - 15 + Math.floor((i + 1) / 3) - Math.floor(h / 2);
      const at = x + i * dir;
      if (pass === 'outline') {
        fillRect(c, at - 1, top - 1, 3, h + 2, O);
        continue;
      }
      const band = i === -10 || i === -4 || i === 3;
      fillRect(c, at, top, 1, h, band ? BRASS_DARK : BRASS);
      if (!band) setPixel(c, at, top, BRASS_LIGHT);
      if (!band && h > 2) setPixel(c, at, top + h - 1, BRASS_DARK);
    }
  }
}

/** An iron lantern hung from a post at the back right corner. */
function lantern(c: PixelCanvas, x: number, y: number): void {
  // The tall post and its arm.
  fillRect(c, x - 1, y - 34, 5, 35, O);
  fillRect(c, x, y - 33, 3, 33, post.base);
  fillRect(c, x, y - 33, 1, 33, post.light);
  fillRect(c, x - 9, y - 34, 10, 3, O);
  fillRect(c, x - 8, y - 33, 9, 1, post.light);
  // The lantern.
  fillRect(c, x - 8, y - 31, 1, 2, IRON);
  fillRect(c, x - 11, y - 29, 7, 1, IRON);
  fillRect(c, x - 12, y - 28, 9, 2, IRON);
  fillRect(c, x - 11, y - 26, 7, 7, IRON);
  fillRect(c, x - 10, y - 26, 5, 6, PALETTE.lampShade);
  fillRect(c, x - 8, y - 26, 1, 6, IRON);
  fillRect(c, x - 12, y - 19, 9, 1, IRON);
}

/** A little bench along the back rail. */
function bench(c: PixelCanvas, x: number, y: number): void {
  fillRect(c, x - 1, y - 1, 22, 6, O);
  fillRect(c, x, y, 20, 2, wood.highlight);
  fillRect(c, x, y + 2, 20, 1, wood.light);
  fillRect(c, x, y + 3, 20, 1, wood.dark);
  for (const px of [x + 1, x + 17]) {
    fillRect(c, px - 1, y + 4, 4, 4, O);
    fillRect(c, px, y + 4, 2, 3, post.base);
  }
}

function lookout(sea: SeaSide): PixelCanvas {
  const c = createPixelCanvas(LOOKOUT_SPRITE.width, LOOKOUT_SPRITE.height);
  under(c);
  floor(c);
  backRail(c);
  // The bench keeps out of the telescope's way.
  bench(c, sea === 'left' ? D.l + 50 : D.l + 8, D.t + 2);
  sideRail(c, D.l);
  sideRail(c, D.r - 3);
  lantern(c, D.r - 3, D.t + 1);
  if (sea === 'up') telescope(c, LOOKOUT_SPRITE.width / 2, D.t + 14, sea);
  else telescope(c, sea === 'left' ? D.l + 15 : D.r - 16, D.t + 26, sea);
  frontSteps(c);
  frontRail(c);
  return c;
}

export function paintStargazingSprites(): SpriteSource[] {
  return (['left', 'up', 'right'] as const).map((sea) => ({
    key: `lookout_${sea}`,
    frames: [lookout(sea)],
  }));
}
