// Upstairs at the inn: a bed made up in blue and white, the window over the lake with the seat in it, a
// washstand, the guest book on its desk, and a suitcase nobody came back for.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { FARM } from './farmTones';
import { stamp } from './paint';
import { LAKE_VIEWS, lakeViewKey, paintView, PANE, VIEW_BOAT_KEY } from './paintLakeView';
import { PALETTE } from './palette';
import { dab, lit, ROOM, rngFor, vessel } from './roomTones';
import { board, rimAround, upright } from './timber';

const { oak, walnut, linen, glaze, leaf } = ROOM;
const { blue, tomato, straw, enamel } = FARM;
const BRASS = PALETTE.gold;

export const LAKE_BARS_KEY = 'lake_window_bars';

/** The frame's crosspieces, over the view and whatever sails through it. */
function bars(c: PixelCanvas): void {
  const { x, y, width, height } = PANE;
  for (const at of [12, 25]) {
    fillRect(c, x + at, y, 1, height, linen.light);
    fillRect(c, x + at + 1, y, 1, height, linen.dark);
  }
  fillRect(c, x, y + 6, width, 1, linen.light);
}

/** 48×28 on the wall over 3×1: the window by day, white-painted, curtains tied back, a geranium. */
function window(): PixelCanvas {
  const c = paintView('day');
  const { x, y, width, height } = PANE;
  fillRect(c, x - 2, y - 2, width + 4, 2, linen.light);
  fillRect(c, x - 2, y - 2, width + 4, 1, linen.highlight);
  for (const side of [x - 2, x + width]) fillRect(c, side, y, 2, height, linen.base);
  fillRect(c, x - 3, y + height, width + 6, 2, linen.light);
  fillRect(c, x - 3, y + height + 1, width + 6, 1, linen.dark);
  bars(c);
  curtains(c);
  rimAround(c);
  return c;
}

/** Blue-sprigged curtains, tied back with red, and the rail they hang on. */
function curtains(c: PixelCanvas): void {
  board(c, 0, 0, 48, 2, oak, rngFor('curtain rail'));
  for (let y = 2; y < 24; y++) {
    const wide = y < 14 ? Math.round(8 - y * 0.35) : 3 + Math.round((y - 14) * 0.25);
    for (let i = 0; i < wide; i++) {
      const tone = i % 3 === 0 ? blue.base : i % 3 === 1 ? blue.light : lit(blue.light, 1.1);
      setPixel(c, i, y, tone);
      setPixel(c, 47 - i, y, lit(tone, 0.94));
    }
  }
  for (const x of [0, 44]) fillRect(c, x, 14, 4, 2, tomato.base);
}

/** 48×28: what stays in front of the changing view. */
function barsOnly(): PixelCanvas {
  const c = createPixelCanvas(48, 28);
  bars(c);
  curtains(c);
  return c;
}

/** 7×7: a sail, far out (and the same on the other tack). */
function boat(otherWay: boolean): PixelCanvas {
  const c = createPixelCanvas(7, 7);
  // prettier-ignore
  stamp(c, 0, 0, ['...w...', '..ww...', '.www.r.', 'wwww.r.', '...k...', 'bbbbbbb', '.bbbbb.'].map((row) => (otherWay ? [...row].reverse().join('') : row)), {
    w: linen.highlight, r: tomato.light, k: walnut.dark, b: walnut.base,
  });
  return c;
}

/** 48×22 over 3×1: a seat the width of the window, on a chest, with cushions. */
function windowSeat(): PixelCanvas {
  const c = createPixelCanvas(48, 22);
  const rng = rngFor('window seat');
  for (const y of [9, 13, 17]) board(c, 1, y, 46, 4, oak, rng);
  for (const x of [1, 16, 31, 45]) upright(c, x, 9, 2, 12, oak, rng);
  for (let x = 1; x < 47; x++) {
    const seam = (x - 1) % 15 === 14;
    for (let y = 4; y < 9; y++) {
      const tone = y === 4 ? blue.highlight : y === 8 ? blue.dark : blue.light;
      setPixel(c, x, y, seam ? blue.base : tone);
    }
  }
  // prettier-ignore
  for (const [x, ramp] of [[2, tomato], [39, straw]] as const) stamp(c, x, 0, ['.hhhh..', 'hbbbbb.', 'hbwbbbd', 'hbbbwbd', 'hbbbbbd', '.ddddd.'], { h: ramp.highlight, b: ramp.light, d: ramp.base, w: linen.highlight });
  rimAround(c);
  return c;
}

/** 32×40 over 2×2: the guest bed, a white iron one, blue-checked. */
function bed(): PixelCanvas {
  const c = createPixelCanvas(32, 40);
  for (const x of [1, 28]) {
    fillRect(c, x, 3, 2, 35, enamel.light);
    fillRect(c, x + 1, 4, 1, 34, enamel.base);
    fillRect(c, x, 1, 2, 2, BRASS.light);
  }
  fillRect(c, 3, 4, 25, 1, enamel.light);
  for (let x = 6; x < 27; x += 4) fillRect(c, x, 5, 1, 7, enamel.light);
  // prettier-ignore
  stamp(c, 12, 0, ['..eeee..', '.e.ee.e.', 'e.e..e.e', 'ee....ee'], { e: enamel.light });
  fillRect(c, 3, 12, 25, 9, linen.base);
  for (const x of [4, 16]) {
    fillRect(c, x, 11, 11, 7, linen.light);
    fillRect(c, x, 11, 11, 1, linen.highlight);
    fillRect(c, x, 17, 11, 1, linen.dark);
  }
  fillRect(c, 3, 19, 25, 3, linen.highlight);
  for (let y = 22; y < 37; y++) {
    for (let x = 3; x < 28; x++) {
      const [a, b] = [(x - 3) % 6 < 3, (y - 22) % 6 < 3];
      const tone = a && b ? blue.base : a || b ? blue.highlight : linen.light;
      setPixel(c, x, y, lit(tone, y > 34 ? 0.82 : x > 25 ? 0.86 : 1));
    }
  }
  // A sprig of lavender on the turned-down sheet.
  // prettier-ignore
  stamp(c, 13, 19, ['p.....', 'ppgggg', 'p.....'], { p: hexToRgba('#9a7ac8'), g: leaf.light });
  fillRect(c, 1, 37, 29, 1, enamel.light);
  fillRect(c, 1, 38, 29, 1, enamel.dark);
  rimAround(c);
  return c;
}

/** 16×30 over 1×1: a little table: a lamp, a glass of water, a book with a ribbon in it. */
function bedside(): PixelCanvas {
  const c = createPixelCanvas(16, 30);
  const rng = rngFor('bedside');
  for (const x of [2, 12]) upright(c, x, 19, 2, 10, oak, rng);
  board(c, 1, 16, 14, 3, oak, rng);
  board(c, 3, 19, 10, 4, oak, rng);
  setPixel(c, 8, 21, BRASS.light);
  // prettier-ignore
  stamp(c, 2, 5, ['..sss..', '.sssss.', '.sssss.', 'sssssss', 'sssssss', '...k...', '..bbb..', '.hbbbd.', '.hbbbd.', '..ddd..', '..bbb..'], {
    s: PALETTE.lampShade, k: BRASS.dark, h: glaze.highlight, b: glaze.light, d: glaze.base,
  });
  // prettier-ignore
  stamp(c, 9, 13, ['rrrrr', 'wwwwr', 'rrrrr'], { r: tomato.base, w: linen.light });
  rimAround(c);
  return c;
}

/** 16×30 over 1×1: a washstand: a jug in a basin, and a towel that is meant to be a swan. */
function washstand(): PixelCanvas {
  const c = createPixelCanvas(16, 30);
  const rng = rngFor('washstand');
  for (const x of [2, 12]) upright(c, x, 17, 2, 12, walnut, rng);
  board(c, 1, 15, 14, 2, linen, rng);
  board(c, 3, 17, 10, 2, walnut, rng);
  board(c, 3, 24, 10, 2, walnut, rng);
  // prettier-ignore
  stamp(c, 2, 4, ['..ww...', '.wwww..', '.wbbwk.', '.hwww.k', '.hwwd.k', '.hwwdk.', '.hwwd..', 'wwwwwww', 'bbbbbbb', '.wwwwd.', '..wwd..'], {
    w: linen.light, h: linen.highlight, d: linen.dark, b: blue.light, k: linen.base,
  });
  // prettier-ignore
  stamp(c, 9, 8, ['ww...', 'ow...', '.w...', '.w.w.', '.wwww', '.wwww', '..ww.'], { w: linen.highlight, o: straw.base });
  // prettier-ignore
  stamp(c, 4, 19, ['rrwwrrww', 'rrwwrrww', 'rrwwrrww', 'rrwwrrww'], { r: tomato.light, w: linen.light });
  rimAround(c);
  return c;
}

/** 32×28 over 2×1: the desk, the guest book open on it, a pen on a string, and a jar of sweets. */
function desk(): PixelCanvas {
  const c = createPixelCanvas(32, 28);
  const rng = rngFor('guest desk');
  fillRect(c, 9, 18, 14, 8, walnut.outline);
  for (const x of [2, 23]) {
    board(c, x, 16, 7, 5, oak, rng);
    board(c, x, 21, 7, 5, oak, rng);
    dab(c, [[x + 3, 18], [x + 3, 23]], BRASS.light); // prettier-ignore
    fillRect(c, x, 26, 2, 1, oak.dark);
    fillRect(c, x + 5, 26, 2, 1, oak.dark);
  }
  board(c, 1, 12, 30, 2, oak, rng);
  board(c, 1, 14, 30, 2, oak, rng);
  // prettier-ignore
  stamp(c, 9, 7, ['.wwwww.wwwww.', 'wwwwwwdwwwwww', 'wkkkkwdwkkkww', 'wwwwwwdwwwwww', 'wkkkwwdwkkkkw', 'rrrrrrrrrrrrr'], {
    w: linen.highlight, d: linen.dark, k: glaze.base, r: tomato.base,
  });
  for (const [x, y] of [
    [22, 8],
    [23, 7],
    [24, 6],
    [25, 5],
  ] as const)
    setPixel(c, x, y, walnut.base);
  // prettier-ignore
  stamp(c, 26, 6, ['.ooo', 'gggg', 'grgy', 'gygr', 'grbg', 'gggg'], { o: oak.light, g: glaze.highlight, r: tomato.light, y: straw.light, b: blue.light });
  vessel(c, 3, 8, 4, 4, BRASS);
  fillRect(c, 4, 3, 2, 5, linen.light);
  setPixel(c, 4, 2, PALETTE.fire.bright);
  rimAround(c);
  return c;
}

/** 16×16 over 1×1: a leather suitcase with a label from everywhere. */
function suitcase(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const hide = PALETTE.terracotta;
  stamp(c, 5, 1, ['.kkkk.', 'k....k', 'k....k'], { k: walnut.dark });
  fillRect(c, 1, 4, 14, 11, hide.base);
  fillRect(c, 1, 4, 14, 1, hide.light);
  fillRect(c, 1, 5, 1, 9, hide.light);
  fillRect(c, 14, 5, 1, 10, hide.dark);
  fillRect(c, 1, 14, 14, 1, hide.dark);
  for (const x of [3, 12]) {
    fillRect(c, x, 4, 1, 11, walnut.light);
    setPixel(c, x, 7, BRASS.light);
  }
  for (const [x, y] of [[1, 4], [14, 4], [1, 14], [14, 14]] as const) setPixel(c, x, y, BRASS.base); // prettier-ignore
  // prettier-ignore
  stamp(c, 5, 6, ['www', 'bbb', 'www'], { w: linen.light, b: blue.base });
  stamp(c, 8, 10, ['yyy', 'yry'], { y: straw.light, r: tomato.base });
  stamp(c, 5, 11, ['gw', 'wg'], { g: leaf.light, w: linen.highlight });
  rimAround(c);
  return c;
}

export function paintGuestRoomSprites(): SpriteSource[] {
  return [
    { key: 'guest_bed', frames: [bed()] },
    { key: 'bedside', frames: [bedside()] },
    { key: 'lake_window', frames: [window()] },
    ...LAKE_VIEWS.map((kind) => ({ key: lakeViewKey(kind), frames: [paintView(kind)] })),
    { key: LAKE_BARS_KEY, frames: [barsOnly()] },
    { key: VIEW_BOAT_KEY, frames: [boat(false), boat(true)] },
    { key: 'window_seat', frames: [windowSeat()] },
    { key: 'washstand', frames: [washstand()] },
    { key: 'guest_desk', frames: [desk()] },
    { key: 'old_suitcase', frames: [suitcase()] },
  ];
}
