// What stands on the lookout's deck: the brass telescope on its wooden tripod (pointing to where the sea
// is), a bench with a folded blanket for cool nights, and the lantern on its bracket (its glass is a lamp
// shade, so it glows at night, see paintLights.ts). Lit from the top-left.
import { fillRect, hexToRgba, setPixel, type PixelCanvas } from '@/shared/render/pixelCanvas';
import type { SeaSide } from '../core/world/lookout';
import { stamp } from './paint';
import { PALETTE } from './palette';
import { rngFor } from './roomTones';
import { board } from './timber';

const WOOD = PALETTE.dock;
const POST = PALETTE.bark;
const IRON = PALETTE.charcoal;
const BRASS = PALETTE.gold;
const LENS = hexToRgba('#bfe6f4');
const BLANKET = PALETTE.quilt;

/** Three turned legs, spread, with an iron head; its feet at (x, y). */
function tripod(c: PixelCanvas, x: number, y: number): void {
  for (let i = 0; i < 12; i++) {
    const spread = Math.round(i * 0.46);
    setPixel(c, x, y - 11 + i - 2, POST.dark);
    for (const side of [-1, 1]) {
      setPixel(c, x + side * spread, y - 11 + i, side < 0 ? WOOD.light : WOOD.base);
      setPixel(c, x + side * spread + 1, y - 11 + i, POST.outline);
    }
  }
  fillRect(c, x - 2, y - 13, 5, 3, IRON.dark);
  fillRect(c, x - 2, y - 13, 4, 1, IRON.light);
}

/** A tube of brass seen from its side or its end: bright along the lit edge, dark along the other. */
function tube(c: PixelCanvas, x: number, y: number, width: number, height: number): void {
  fillRect(c, x - 1, y, width + 2, height, BRASS.outline);
  for (let i = 0; i < width; i++) {
    const tone =
      i === 0 ? BRASS.light : i === 1 ? BRASS.highlight : i < width - 2 ? BRASS.base : BRASS.dark;
    fillRect(c, x + i, y, 1, height, tone);
  }
}

/** The telescope, tilted up and out to sea: three sections, widest at the far end. */
export function telescope(c: PixelCanvas, x: number, y: number, sea: SeaSide): void {
  tripod(c, x, y);
  if (sea === 'up') {
    // Pointing away from us: the eyepiece nearest, the wide end above, a ring where the sections meet.
    fillRect(c, x - 3, y - 29, 7, 1, BRASS.outline);
    tube(c, x - 3, y - 28, 7, 8);
    tube(c, x - 2, y - 20, 5, 7);
    tube(c, x - 1, y - 13, 3, 4);
    for (const [dx, dy, w] of [[-4, -21, 9], [-3, -14, 7]] as const) fillRect(c, x + dx, y + dy, w, 1, BRASS.dark); // prettier-ignore
    fillRect(c, x - 3, y - 28, 7, 1, BRASS.highlight);
    fillRect(c, x - 1, y - 9, 3, 1, IRON.dark);
    return;
  }
  const dir = sea === 'left' ? 1 : -1;
  const top = (i: number, height: number): number =>
    y - 15 + Math.floor((i + 1) / 3) - Math.floor(height / 2);
  const heightAt = (i: number): number => (i < -4 ? 6 : i < 3 ? 4 : 3);
  for (const pass of ['outline', 'brass'] as const) {
    for (let i = -11; i <= 9; i++) {
      const h = heightAt(i);
      const at = x + i * dir;
      if (pass === 'outline') {
        fillRect(c, at - 1, top(i, h) - 1, 3, h + 2, BRASS.outline);
        continue;
      }
      const ring = i === -10 || i === -4 || i === 3;
      for (let row = 0; row < h; row++) {
        const tone = row === 0 ? BRASS.light : row === 1 ? BRASS.highlight : row < h - 1 ? BRASS.base : BRASS.dark; // prettier-ignore
        setPixel(
          c,
          at,
          top(i, h) + row,
          i === -11 ? LENS : i === 9 ? IRON.dark : ring ? BRASS.dark : tone,
        );
      }
    }
  }
}

/** An iron lantern hung from a bracket on a tall post, its foot at (x, y). */
export function lantern(c: PixelCanvas, x: number, y: number): void {
  fillRect(c, x - 1, y - 33, 5, 34, POST.outline);
  fillRect(c, x, y - 33, 3, 33, POST.base);
  fillRect(c, x, y - 33, 1, 33, POST.light);
  fillRect(c, x + 2, y - 33, 1, 33, POST.dark);
  fillRect(c, x - 1, y - 34, 5, 1, WOOD.highlight);
  // The arm, a brace curling up to it.
  fillRect(c, x - 10, y - 32, 10, 2, IRON.dark);
  fillRect(c, x - 10, y - 32, 10, 1, IRON.light);
  for (const [dx, dy] of [[-2, -27], [-3, -28], [-4, -29], [-4, -30]] as const) setPixel(c, x + dx, y + dy, IRON.base); // prettier-ignore
  // prettier-ignore
  stamp(c, x - 13, y - 30, [
    '....k....',
    '...kik...',
    '..kihhk..',
    '.kiihhkk.',
    'kkkkkkkkk',
    '.kllkllk.',
    '.kllkllk.',
    '.kllkllk.',
    '.kllkllk.',
    '.kllkllk.',
    'kkkkkkkkk',
    '..kiikk..',
  ], { k: IRON.dark, i: IRON.base, h: IRON.highlight, l: PALETTE.lampShade });
}

/** A little bench along the back rail, a blanket folded over one end. */
export function bench(c: PixelCanvas, x: number, y: number): void {
  const rng = rngFor('lookout bench');
  for (const px of [x + 1, x + 16]) {
    fillRect(c, px - 1, y + 4, 5, 5, POST.outline);
    fillRect(c, px, y + 4, 3, 4, POST.base);
    fillRect(c, px, y + 4, 1, 4, POST.light);
  }
  fillRect(c, x - 1, y - 1, 22, 7, WOOD.outline);
  board(c, x, y, 20, 2, PALETTE.fence, rng);
  board(c, x, y + 2, 20, 3, PALETTE.fence, rng);
  fillRect(c, x + 12, y - 1, 7, 8, BLANKET.dark);
  fillRect(c, x + 12, y - 1, 6, 7, BLANKET.base);
  fillRect(c, x + 12, y - 1, 6, 1, BLANKET.light);
  for (const row of [1, 4]) fillRect(c, x + 12, y + row, 6, 1, PALETTE.fence.highlight);
}
