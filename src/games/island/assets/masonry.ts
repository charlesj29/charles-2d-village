// Stone and brick: walls of field stones of every size, footings and door steps, and the chimneys (each
// house has its own: field stone, brick or limewash, with clay pots). Light comes from the top-left.
import type { Rng } from '@/shared/engine/random';
import {
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { rngFor } from './roomTones';

const O = PALETTE.wall.outline;

interface Stone {
  readonly light: Rgba;
  readonly base: Rgba;
  readonly dark: Rgba;
}
const stone = (light: string, base: string, dark: string): Stone => ({
  light: hexToRgba(light),
  base: hexToRgba(base),
  dark: hexToRgba(dark),
});

/** Field stones: mostly warm grey, some sandy, some bluish. */
const FIELD: readonly Stone[] = [
  stone('#cdc7bc', '#aea79d', '#8a847c'),
  stone('#c2bcb2', '#a09a92', '#7e7872'),
  stone('#d6cab2', '#b8a98e', '#94866e'),
  stone('#b8bcc0', '#969ba2', '#747981'),
  stone('#c4b4a0', '#a29280', '#7e7062'),
];
const MORTAR = hexToRgba('#6b625b');
const BRICKS: readonly Stone[] = [
  stone('#cf7a5c', '#b0583e', '#83392a'),
  stone('#c26a50', '#9e4a36', '#743024'),
  stone('#d88c68', '#bd6848', '#8c4530'),
];
const BRICK_MORTAR = hexToRgba('#5c2c22');
const LIME = stone('#fff6e2', '#eadcc0', '#c4b292');
const SLAB = stone('#dcd8d0', '#b6b1a9', '#86817a');
const POT = stone('#e89a68', '#c4683e', '#8a4228');

/** One stone in its bed of mortar: lit along the top and left, its corners worn off. */
function layStone(c: PixelCanvas, x: number, y: number, w: number, h: number, s: Stone): void {
  fillRect(c, x, y, w, h, s.base);
  fillRect(c, x, y, w, 1, s.light);
  if (h > 2) {
    fillRect(c, x, y + h - 1, w, 1, s.dark);
    fillRect(c, x + w - 1, y + 1, 1, h - 1, s.dark);
    setPixel(c, x, y + 1, s.light);
  }
  if (w > 3 && h > 2) {
    setPixel(c, x + w - 1, y, s.dark);
    setPixel(c, x, y + h - 1, MORTAR);
    setPixel(c, x + w - 1, y + h - 1, MORTAR);
  }
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const pick = <T>(rng: Rng, from: readonly [T, ...T[]] | readonly T[], fallback: T): T =>
  from[rng.int(0, from.length - 1)] ?? fallback;

/** A wall of field stones: uneven courses, no two stones alike. */
export function stoneWall(c: PixelCanvas, b: Box, name = 'stone wall'): void {
  const rng = rngFor(name);
  fillRect(c, b.left, b.top, b.right - b.left + 1, b.bottom - b.top + 1, MORTAR);
  let y = b.top;
  while (y <= b.bottom) {
    const h = Math.min(rng.int(3, 5), b.bottom - y + 1);
    let x = b.left - rng.int(0, 3);
    while (x <= b.right) {
      const w = rng.int(4, 9);
      const from = Math.max(b.left, x);
      const wide = Math.min(b.right, x + w - 1) - from + 1;
      const [first] = FIELD;
      if (wide > 0 && first) layStone(c, from, y, wide, h, pick(rng, FIELD, first));
      x += w + 1;
    }
    y += h + 1;
  }
}

/** A footing of bigger stones along the bottom, a worn slab for a step before the door. */
export function stoneBase(
  c: PixelCanvas,
  left: number,
  right: number,
  top: number,
  bottom: number,
  doorX: number,
): void {
  const rng = rngFor(`footing ${left} ${right} ${doorX}`);
  fillRect(c, left, top, right - left + 1, bottom - top + 1, MORTAR);
  for (let y = top; y <= bottom; y += 4) {
    const h = Math.min(4, bottom - y + 1);
    for (let x = left + (y > top ? -3 : 0); x <= right;) {
      const w = rng.int(6, 11);
      const from = Math.max(left, x);
      const wide = Math.min(right, x + w - 1) - from + 1;
      const [first] = FIELD;
      if (wide > 1 && first) layStone(c, from, y, wide, h, pick(rng, FIELD.slice(0, 4), first));
      x += w + 1;
    }
  }
  fillRect(c, doorX - 10, top, 20, 4, MORTAR);
  fillRect(c, doorX - 9, top, 18, 3, SLAB.base);
  fillRect(c, doorX - 9, top, 18, 1, SLAB.light);
  fillRect(c, doorX - 9, top + 2, 18, 1, SLAB.dark);
}

/** A clay chimney pot standing on `foot`, 4 wide: a rolled rim round a sooty mouth. */
function clayPot(c: PixelCanvas, x: number, foot: number): void {
  fillRect(c, x - 1, foot - 4, 6, 5, O);
  fillRect(c, x, foot - 2, 4, 3, POT.base);
  fillRect(c, x, foot - 2, 1, 3, POT.light);
  fillRect(c, x + 3, foot - 2, 1, 3, POT.dark);
  fillRect(c, x - 1, foot - 3, 6, 1, POT.light);
  setPixel(c, x + 4, foot - 3, POT.dark);
  fillRect(c, x, foot - 4, 4, 1, hexToRgba('#2a1a18'));
}

export interface ChimneyLook {
  readonly build: 'field' | 'brick' | 'lime';
  readonly width?: number;
  /** Clay pots on top: none, one or a pair. */
  readonly pots?: 0 | 1 | 2;
  readonly name?: string;
}

/** A chimney stack whose cap is at `top`; returns where its smoke leaves. */
export function chimney(
  c: PixelCanvas,
  left: number,
  top: number,
  height: number,
  look: ChimneyLook,
): { x: number; y: number } {
  const w = look.width ?? 10;
  const pots = look.pots ?? 1;
  const middle = left + Math.floor(w / 2);
  if (pots === 1) clayPot(c, middle - 2, top - 1);
  if (pots === 2) {
    clayPot(c, left, top - 1);
    clayPot(c, left + w - 4, top - 1);
  }
  fillRect(c, left - 1, top, w + 2, height + 1, O);
  const stack = { left, top: top + 3, right: left + w - 1, bottom: top + height - 1 };
  if (look.build === 'field') stoneWall(c, stack, look.name ?? `chimney ${left} ${top}`);
  else if (look.build === 'brick') brickwork(c, stack, look.name ?? `chimney ${left} ${top}`);
  else {
    fillRect(c, stack.left, stack.top, w, stack.bottom - stack.top + 1, LIME.base);
    fillRect(c, stack.left, stack.top, 2, stack.bottom - stack.top + 1, LIME.light);
    // Where the limewash has come off, the stones under it.
    for (const [dx, dy] of [[3, 3], [5, 7]] as const) if (dy < height - 4) layStone(c, left + dx, stack.top + dy, 3, 2, FIELD[2] ?? LIME); // prettier-ignore
  }
  // The side away from the light, and the shade under the cap.
  for (let y = stack.top; y <= stack.bottom; y++) {
    for (const [x, share] of [[stack.right, 0.72], [stack.right - 1, 0.86]] as const) darken(c, x, y, share); // prettier-ignore
  }
  for (let x = stack.left; x <= stack.right; x++) darken(c, x, stack.top, 0.68);
  // The cap: a slab a little wider than the stack.
  fillRect(c, left - 2, top - 1, w + 4, 4, O);
  fillRect(c, left - 1, top, w + 2, 2, SLAB.base);
  fillRect(c, left - 1, top, w + 2, 1, SLAB.light);
  setPixel(c, left + w, top, SLAB.base);
  setPixel(c, left + w, top + 1, SLAB.dark);
  if (pots === 1) setPixel(c, middle, top, SLAB.base);
  return { x: pots === 2 ? left + 2 : middle, y: pots === 0 ? top - 2 : top - 6 };
}

function darken(c: PixelCanvas, x: number, y: number, share: number): void {
  const i = (y * c.width + x) * 4;
  for (let k = 0; k < 3; k++) c.data[i + k] = Math.round((c.data[i + k] ?? 0) * share);
}

/** Bricks in staggered courses, each fired a little differently. */
export function brickwork(c: PixelCanvas, b: Box, name: string): void {
  const rng = rngFor(name);
  fillRect(c, b.left, b.top, b.right - b.left + 1, b.bottom - b.top + 1, BRICK_MORTAR);
  for (let y = b.top, course = 0; y <= b.bottom; y += 3, course++) {
    for (let x = b.left - (course % 2) * 2; x <= b.right; x += 5) {
      const from = Math.max(b.left, x);
      const wide = Math.min(b.right, x + 3) - from + 1;
      const [first] = BRICKS;
      if (wide < 1 || !first) continue;
      const brick = pick(rng, BRICKS, first);
      fillRect(c, from, y, wide, Math.min(2, b.bottom - y + 1), brick.base);
      fillRect(c, from, y, wide, 1, brick.light);
      if (wide > 2) setPixel(c, from + wide - 1, y, brick.base);
    }
  }
}
