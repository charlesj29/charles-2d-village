// The things along the brook (its water and banks are `paintBrook.ts`): the ferns, the mossy stones round the
// spring, and the arched footbridge where a trail crosses it. Lit from the top-left. Pure.
import { createRng, hashString } from '@/shared/engine/random';
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { paintStone } from './stonework';

const ROCK = PALETTE.rock;
const LEAFY = PALETTE.leafy;
const D = PALETTE.dock;

/** Paints a little picture given as rows of letters (`.` = nothing) from (x, y). */
function stamp(
  c: PixelCanvas,
  x: number,
  y: number,
  rows: readonly string[],
  colours: Readonly<Record<string, Rgba>>,
): void {
  rows.forEach((row, dy) => {
    [...row].forEach((letter, dx) => {
      const colour = colours[letter];
      if (colour) setPixel(c, x + dx, y + dy, colour);
    });
  });
}

/** A fern (11×8) from its top-left: fronds arching out from the middle, their tips drooping. */
export function fern(c: PixelCanvas, x: number, y: number): void {
  // prettier-ignore
  stamp(c, x, y, [
    '....h.h....',
    '..h.l.l.h..',
    '.hl.blb.lh.',
    'hl.bdbdb.lh',
    'l.bd.b.db.l',
    'b.d.dbd.d.b',
    '...ddbdd...',
    '....ooo....',
  ], { o: LEAFY.outline, d: LEAFY.dark, b: LEAFY.base, l: LEAFY.light, h: LEAFY.highlight });
}
export const FERN_SIZE = { width: 11, height: 8 } as const;

/** The same picture the other way round (left ↔ right). */
export function mirrored(source: PixelCanvas): PixelCanvas {
  const c = createPixelCanvas(source.width, source.height);
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      setPixel(c, source.width - 1 - x, y, getPixel(source, x, y));
    }
  }
  return c;
}

/** The spring's size: two tiles wide and a little more, standing up into the row above. */
export const SPRING_SIZE = { width: 40, height: 36 } as const;

/**
 * The stones round the spring, opening to the left (the brook leaves that way): mossy boulders, the big ones
 * behind, a fern either end. The pool between them is the brook's own (`paintBrook.ts`).
 */
export function paintSpring(): PixelCanvas {
  const c = createPixelCanvas(SPRING_SIZE.width, SPRING_SIZE.height);
  const rng = createRng(hashString('spring'));
  fern(c, 4, 9);
  // (From the back to the front.)
  for (const [x, y, rx, ry, moss] of [
    [15, 14, 4.6, 4, 0.8],
    [31, 14, 4.4, 4.2, 0.5],
    [23, 11.5, 6, 5.4, 1],
    [9.5, 18.5, 2.4, 2, 0],
    [35, 20, 3.8, 3.6, 0.9],
    [36, 26, 2.6, 2.2, 0],
    [32, 30, 4, 3.4, 0.7],
    [25.5, 33, 2.8, 2.2, 0],
    [19.5, 33.6, 1.8, 1.5, 0],
  ] as const) {
    paintStone(c, [{ x, y, rx, ry }], ROCK, rng, moss);
  }
  fern(c, 28, 2);
  fern(c, 30, 28);
  return c;
}

const ROPE = { light: hexToRgba('#e8d3a0'), dark: hexToRgba('#a98a56') } as const;

/** A round post: lit on the left, a pale worn top. */
function post(c: PixelCanvas, x: number, top: number, height: number): void {
  fillRect(c, x, top + 1, 1, height - 1, D.light);
  fillRect(c, x + 1, top + 1, 1, height - 1, D.base);
  fillRect(c, x + 2, top + 1, 1, height - 1, D.outline);
  fillRect(c, x, top, 3, 2, D.highlight);
  setPixel(c, x + 2, top + 1, D.light);
  setPixel(c, x + 1, top + 2, D.dark);
}

/** Rope between two points, sagging in the middle by `sag` that way. */
function rope(
  c: PixelCanvas,
  from: readonly [number, number],
  to: readonly [number, number],
  sag: readonly [number, number],
): void {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const bow = 4 * t * (1 - t);
    const x = Math.round(from[0] + (to[0] - from[0]) * t + sag[0] * bow);
    const y = Math.round(from[1] + (to[1] - from[1]) * t + sag[1] * bow);
    setPixel(c, x, y, s % 3 === 2 ? ROPE.dark : ROPE.light);
  }
}

/** A board's tone: brightest at the crown of the arch, a little different from its neighbours. */
function boardTone(t: number, board: number): Rgba {
  const lift = Math.sin(Math.PI * t) + (((board * 7) % 5) - 2) * 0.09;
  return lift > 0.9 ? D.highlight : lift > 0.5 ? D.light : D.base;
}

/** The footbridge's size, its deck running up and down (the trail's way) over the banks either side. */
export const FOOTBRIDGE_SIZE = { width: 26, height: 32 } as const;

/** An arched plank bridge seen along its deck: it bows out in the middle, where it is nearest the light. */
export function paintFootbridge(): PixelCanvas {
  const { width, height } = FOOTBRIDGE_SIZE;
  const c = createPixelCanvas(width, height);
  const [top, bottom] = [4, 28];
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / (bottom - top);
    const bow = Math.round(Math.sin(Math.PI * t) * 1.4);
    const [left, right] = [6 - bow, 19 + bow];
    const row = (y - top) % 4;
    const board = Math.floor((y - top) / 4);
    for (let x = left; x <= right; x++) {
      const grain = (x * 5 + board * 11) % 13 === 0;
      const tone = row === 3 ? D.dark : row === 0 ? D.highlight : boardTone(t, board);
      setPixel(c, x, y, grain && row === 1 ? D.dark : x > right - 2 && row !== 3 ? D.base : tone);
    }
    setPixel(c, left - 1, y, D.outline);
    setPixel(c, right + 1, y, D.outline);
  }
  fillRect(c, 6, bottom + 1, 14, 1, D.outline);
  for (const [x, sag] of [
    [3, -1],
    [22, 1],
  ] as const) {
    rope(c, [x, 3], [x, 14], [sag * 1.4, 0]);
    rope(c, [x, 16], [x, 27], [sag * 1.4, 0]);
    post(c, x - 1, 0, 7);
    post(c, x - 1 + sag, 12, 7);
    post(c, x - 1, 24, 7);
  }
  return c;
}

/** Its size with the deck running across the picture. */
export const FOOTBRIDGE_ACROSS_SIZE = { width: 32, height: 26 } as const;

/** The same bridge from its side: the deck humps up, its beam showing under the near edge. */
export function paintFootbridgeAcross(): PixelCanvas {
  const { width, height } = FOOTBRIDGE_ACROSS_SIZE;
  const c = createPixelCanvas(width, height);
  const arch = (x: number): number => Math.round(Math.sin((Math.PI * (x - 3)) / (width - 7)) * 3);
  for (let x = 3; x <= width - 4; x++) {
    const [top, bottom] = [8 - arch(x), 20 - arch(x)];
    const column = (x - 3) % 4;
    const board = Math.floor((x - 3) / 4);
    for (let y = top; y <= bottom; y++) {
      const tone =
        column === 3
          ? D.dark
          : column === 0
            ? D.highlight
            : boardTone((x - 3) / (width - 7), board);
      setPixel(c, x, y, y === bottom ? D.base : tone);
    }
    setPixel(c, x, top - 1, D.outline);
    fillRect(c, x, bottom + 1, 1, 2, D.dark);
    setPixel(c, x, bottom + 3, D.outline);
  }
  for (const [y, lift] of [
    [0, 3],
    [14, 3],
  ] as const) {
    rope(c, [3, y + 4], [15, y + 4 - lift], [0, 1]);
    rope(c, [17, y + 4 - lift], [28, y + 4], [0, 1]);
    post(c, 1, y + 3, 7);
    post(c, 14, y, 7);
    post(c, 28, y + 3, 7);
  }
  return c;
}
