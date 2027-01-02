// The rest of the post office: the sacks off the boat, the map of Pip's round, parcels ready to go out, and
// the desk by the door where you can write a letter.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { parcel, POST } from './paintPostRoom';
import { ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, leaf, glaze } = ROOM;
const SACK = {
  dark: hexToRgba('#a5875a'),
  base: hexToRgba('#cdb083'),
  light: hexToRgba('#e4cda2'),
} as const;

/** A full sack, tied at the neck, the post horn stamped on it. */
function sack(c: PixelCanvas, cx: number, foot: number, size: number): void {
  const body = (grow: number) => (x: number, y: number) =>
    y < foot && insideEllipse(x, y, cx, foot - 7 * size, 7.4 * size + grow, 8 * size + grow);
  fillShape(c, body(0), SACK.dark);
  fillShape(c, (x, y) => body(0)(x, y) && body(0)(x + 2, y + 2), SACK.base);
  fillShape(c, (x, y) => insideEllipse(x, y, cx - 2 * size, foot - 9 * size, 3.4 * size, 4 * size), SACK.light); // prettier-ignore
  const neck = Math.round(foot - 15 * size);
  const x = Math.round(cx);
  fillRect(c, x - 3, neck - 2, 6, 2, SACK.light);
  setPixel(c, x - 4, neck - 3, SACK.light);
  setPixel(c, x + 3, neck - 3, SACK.base);
  fillRect(c, x - 2, neck, 4, 1, POST.wax);
  // prettier-ignore
  stamp(c, x - 4, Math.round(foot - 8 * size), ['.nn....n', 'n..nnnnn', '.nn....n'], { n: POST.navy });
}

/** 32×26 over 2×1: two sacks, one leaning on the other, a letter peeping out. */
function sacks(): PixelCanvas {
  const c = createPixelCanvas(32, 26);
  sack(c, 22.5, 25, 1);
  // prettier-ignore
  stamp(c, 23, 3, ['wwwww', 'wkwkw', 'wwkww'], { w: linen.highlight, k: linen.outline });
  rimAround(c);
  sack(c, 9, 25, 1.05);
  rimAround(c);
  return c;
}

/** 32×24 on the wall: the island on paper, the round in red wool from pin to pin. */
function routeMap(): PixelCanvas {
  const c = createPixelCanvas(32, 24);
  const rng = rngFor('route map');
  board(c, 1, 1, 30, 22, oak, rng);
  fillRect(c, 3, 3, 26, 18, hexToRgba('#bcdce6'));
  fillRect(c, 3, 3, 26, 1, hexToRgba('#9cc4d2'));
  const land = (grow: number) => (x: number, y: number) =>
    insideEllipse(x, y, 15, 12, 10.5 + grow, 6.6 + grow) ||
    insideEllipse(x, y, 20, 10, 6.5 + grow, 5.4 + grow);
  fillShape(c, land(1), hexToRgba('#f0dca8'));
  fillShape(c, land(0), hexToRgba('#a8cc7c'));
  fillShape(c, (x, y) => insideEllipse(x, y, 11, 14, 3.4, 2), hexToRgba('#7cb8d4'));
  for (const [x, y] of [
    [7, 9],
    [9, 8],
    [22, 14],
    [24, 12],
    [12, 7],
  ] as const) {
    // prettier-ignore
    setPixel(c, x, y, leaf.base);
    setPixel(c, x + 1, y, leaf.dark);
  }
  const pins = [[18, 9], [14, 10], [17, 13], [21, 16], [23, 9], [18, 9]] as const; // prettier-ignore
  pins.slice(1).forEach(([x, y], i) => {
    const [fromX, fromY] = pins[i] ?? [x, y];
    const steps = Math.max(Math.abs(x - fromX), Math.abs(y - fromY));
    for (let s = 0; s <= steps; s++) {
      setPixel(c, Math.round(fromX + ((x - fromX) * s) / steps), Math.round(fromY + ((y - fromY) * s) / steps), POST.wax); // prettier-ignore
    }
  });
  for (const [x, y] of pins) setPixel(c, x, y, PALETTE.gold.highlight);
  for (const [x, y] of [[4, 4], [27, 4], [4, 19], [27, 19]] as const) setPixel(c, x, y, PALETTE.gold.base); // prettier-ignore
  rimAround(c);
  return c;
}

/** 32×28 over 2×1: a sloping desk, paper, a quill in its inkwell, a slot for what you wrote. */
function writingDesk(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  const rng = rngFor('writing desk');
  for (const x of [3, 26]) upright(c, x, 18, 3, 9, walnut, rng);
  fillRect(c, 4, 18, 24, 4, walnut.dark);
  fillRect(c, 10, 19, 12, 2, walnut.base);
  setPixel(c, 16, 20, PALETTE.gold.light);
  // A low row of boxes at the back: paper in three colours, a pot of flowers.
  board(c, 2, 4, 28, 3, walnut, rng);
  fillRect(c, 2, 7, 28, 3, walnut.outline);
  for (const [x, colour] of [
    [4, linen.light],
    [11, hexToRgba('#f4c4c0')],
    [18, hexToRgba('#c6dcf0')],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, 7, 5, 3, colour);
  }
  board(c, 1, 9, 30, 4, walnut, rng);
  board(c, 1, 12, 30, 4, walnut, rng);
  fillRect(c, 1, 9, 30, 1, walnut.highlight);
  fillRect(c, 1, 16, 30, 2, walnut.dark);
  // The letter begun, and the pen.
  fillRect(c, 9, 10, 11, 6, linen.highlight);
  for (const [y, width] of [[11, 7], [13, 8]] as const) fillRect(c, 10, y, width, 1, glaze.base); // prettier-ignore
  fillRect(c, 10, 15, 11, 1, linen.dark);
  fillRect(c, 24, 11, 4, 4, POST.navyDark);
  fillRect(c, 24, 11, 4, 1, POST.navyLight);
  rimAround(c);
  // prettier-ignore
  stamp(c, 25, 3, ['....w', '...ww', '..wwd', '..wd.', '.wd..', '.k...', '.k...', 'k....'], {
    w: linen.highlight, d: linen.dark, k: walnut.light,
  });
  return c;
}

/** 32×28 over 2×1: a stack by the door, ready for the cart. */
function pile(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  parcel(c, 2, 27, 16, 11, 'blue');
  parcel(c, 19, 27, 11, 9, 'red');
  rimAround(c);
  parcel(c, 5, 16, 12, 8, 'red');
  parcel(c, 20, 18, 8, 5);
  rimAround(c);
  parcel(c, 8, 8, 7, 5, 'blue');
  rimAround(c);
  return c;
}

export function paintPostCornerSprites(): SpriteSource[] {
  return [
    { key: 'mail_sacks', frames: [sacks()] },
    { key: 'route_map', frames: [routeMap()] },
    { key: 'writing_desk', frames: [writingDesk()] },
    { key: 'parcel_pile', frames: [pile()] },
  ];
}
