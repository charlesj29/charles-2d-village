// The inn's great fireplace: river stones up to the ceiling, a round arch over the fire with the soup
// pot hanging in it, a worn hearthstone, and an oak beam with candles, a clock and a copper jug.
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { paintFireLogs, paintFlames } from './paintFlames';
import { mantel, stonework } from './paintHearths';
import { INSIDE, ROOM } from './roomTones';
import { rimAround } from './timber';

const STONE = ROOM.hearth;
const IRON = ROOM.iron;
const MOUTH = { cx: 24, half: 13, springsAt: 30, floor: 45 } as const;
const MANTEL = { top: 9, height: 4 } as const;
const HEARTHSTONE_TOP = 47;

const inMouth = (x: number, y: number, grow = 0): boolean =>
  y <= MOUTH.floor &&
  (insideEllipse(x, y, MOUTH.cx, MOUTH.springsAt, MOUTH.half + grow, MOUTH.half + grow) ||
    (y >= MOUTH.springsAt && Math.abs(x + 0.5 - MOUTH.cx) <= MOUTH.half + grow));

/** Long stones set on end round the arch. */
function arch(c: PixelCanvas): void {
  for (let y = 0; y <= MOUTH.floor; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!inMouth(x, y, 3.4) || inMouth(x, y)) continue;
      const turn = Math.atan2(MOUTH.springsAt - y, x + 0.5 - MOUTH.cx);
      const joint = y < MOUTH.springsAt ? Math.floor((turn / Math.PI) * 33) % 3 === 0 : (y - MOUTH.springsAt) % 5 === 4; // prettier-ignore
      const edge = !inMouth(x, y, 2.4);
      setPixel(c, x, y, joint ? STONE.outline : edge ? STONE.dark : inMouth(x, y, 1.2) ? STONE.light : STONE.highlight); // prettier-ignore
    }
  }
}

/** The pot on its chain, the soup just showing over its lip. */
function pot(c: PixelCanvas): void {
  for (let y = 18; y < 24; y++) setPixel(c, 23, y, y % 2 === 0 ? IRON.light : IRON.dark);
  // prettier-ignore
  stamp(c, 16, 23, [
    '......oooo.....',
    '...ooo....oo...',
    '..o.........o..',
    '.hlllllllllbbo.',
    'obssssssssssbdo',
    '.olhbbbbbbbbdo.',
    '.ollbbbbbbbddo.',
    '.obbbbbbbbbddo.',
    '..obbbbbbdddo..',
    '...oo.ooo.oo...',
  ], { o: IRON.outline, d: IRON.dark, b: IRON.base, l: IRON.light, h: IRON.highlight, s: hexToRgba('#c98a3e') });
}

/** What stands on the beam: a candle at each end, the clock in the middle, a copper jug. */
function onTheMantel(c: PixelCanvas): void {
  for (const [x, top] of [
    [4, 4],
    [8, 5],
    [42, 4],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, top, 2, MANTEL.top - top, ROOM.linen.light);
    fillRect(c, x + 1, top + 1, 1, MANTEL.top - top - 1, ROOM.linen.dark);
    setPixel(c, x, top - 1, PALETTE.fire.bright);
    setPixel(c, x, top - 2, PALETTE.fire.mid);
  }
  // prettier-ignore
  stamp(c, 19, 1, [
    '...wwww...',
    '..wffffw..',
    '.wffkfffw.',
    '.wffkkffw.',
    '.wffffffw.',
    'wwwffffwww',
    'wgwwwwwwgw',
    'wwwwwwwwww',
  ], { w: ROOM.walnut.base, f: ROOM.linen.highlight, k: ROOM.walnut.outline, g: PALETTE.gold.base });
  // prettier-ignore
  stamp(c, 32, 3, ['.ccc...', '.hcd.c.', 'hccdc.c', 'hcccdc.', 'hcccd..', '.ccd...'], {
    c: ROOM.clay.base,
    h: ROOM.clay.highlight,
    d: ROOM.clay.dark,
  });
}

/** 48×56 over 3×1. */
export function innHearth(frame: number): PixelCanvas {
  const c = createPixelCanvas(48, 56);
  stonework(c, 7, 0, 40, MANTEL.top - 1);
  stonework(c, 1, MANTEL.top + MANTEL.height, 46, HEARTHSTONE_TOP - 1);
  arch(c);
  fillShape(c, (x, y) => inMouth(x, y), INSIDE.soot);
  // The back wall, lit by the fire.
  fillShape(
    c,
    (x, y) => y > 28 && insideEllipse(x, y, MOUTH.cx, 45, 12.5, 15),
    hexToRgba('#41241b'),
  );
  fillShape(c, (x, y) => y > 35 && insideEllipse(x, y, MOUTH.cx, 45, 11, 9), hexToRgba('#6b3020'));
  paintFlames(c, frame, { cx: MOUTH.cx, foot: 43, half: 11, tall: 13 }, (x, y) => inMouth(x, y, -1)); // prettier-ignore
  paintFireLogs(c, frame, 13, 34, 44);
  pot(c);
  mantel(c, MANTEL.top, MANTEL.height);
  // The hearthstone: three long slabs, worn pale where people stand to warm their hands.
  for (const [x, width] of [
    [1, 15],
    [16, 17],
    [33, 14],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, HEARTHSTONE_TOP, width, 8, STONE.light);
    fillRect(c, x, HEARTHSTONE_TOP, width, 1, STONE.highlight);
    fillRect(c, x + 4, HEARTHSTONE_TOP + 2, width - 9, 1, STONE.highlight);
    fillRect(c, x, HEARTHSTONE_TOP + 5, width, 3, STONE.base);
    fillRect(c, x, HEARTHSTONE_TOP + 7, width, 1, STONE.dark);
    fillRect(c, x + width - 1, HEARTHSTONE_TOP, 1, 8, STONE.dark);
  }
  onTheMantel(c);
  rimAround(c);
  return c;
}
