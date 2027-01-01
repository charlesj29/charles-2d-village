// Where the inn's guests sit: the leather wing chairs and the little table by the fire, the rug under
// them, the stools at the counter, and the two walnut tables (one with a game of draughts left on it).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { PALETTE } from './palette';
import { dab, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const LEATHER = {
  dark: hexToRgba('#74282e'),
  base: hexToRgba('#9c3d3f'),
  light: hexToRgba('#bd5a52'),
  highlight: hexToRgba('#dc8672'),
} as const;
const PLUM = PALETTE.plum;
const SAND = hexToRgba('#e6c391');

/** 16×26: a buttoned leather wing chair from the side, its back on the left (or mirrored). */
function armchair(facing: 'right' | 'left'): PixelCanvas {
  const c = createPixelCanvas(16, 26);
  const rect = (x: number, y: number, w: number, h: number, colour: Rgba): void =>
    fillRect(c, facing === 'right' ? x : 16 - x - w, y, w, h, colour);
  const facingLight = facing === 'left';
  // The back, rounded over the top, its wing curling forward.
  rect(2, 1, 4, 1, LEATHER.highlight);
  rect(1, 2, 6, 19, LEATHER.base);
  rect(1, 2, 6, 1, LEATHER.light);
  rect(1, 3, 1, 17, facingLight ? LEATHER.dark : LEATHER.highlight);
  rect(2, 3, 1, 17, facingLight ? LEATHER.base : LEATHER.light);
  rect(6, 3, 2, 8, LEATHER.base);
  rect(7, 3, 1, 7, facingLight ? LEATHER.light : LEATHER.dark);
  rect(8, 4, 1, 5, facingLight ? LEATHER.highlight : LEATHER.dark);
  for (const y of [5, 9]) rect(4, y, 1, 1, LEATHER.dark);
  for (const y of [4, 8]) rect(4, y, 1, 1, LEATHER.highlight);
  // The plump seat, and the front of it with a row of brass studs.
  rect(5, 12, 9, 1, LEATHER.highlight);
  rect(4, 13, 11, 3, LEATHER.light);
  rect(4, 15, 11, 1, LEATHER.base);
  rect(3, 16, 12, 5, LEATHER.base);
  rect(3, 16, 12, 1, LEATHER.dark);
  rect(3, 20, 12, 1, LEATHER.dark);
  for (let x = 4; x < 15; x += 2) rect(x, 19, 1, 1, PALETTE.gold.base);
  // Turned feet.
  for (const x of [3, 12]) {
    rect(x, 21, 2, 3, ROOM.walnut.base);
    rect(x, 21, 1, 3, ROOM.walnut.light);
  }
  rimAround(c);
  return c;
}

/** 16×17: a little round table on one turned leg (the bowls are drawn over it). */
function lowTable(): PixelCanvas {
  const c = createPixelCanvas(16, 17);
  const { oak } = ROOM;
  fillRect(c, 7, 9, 2, 6, oak.base);
  fillRect(c, 7, 9, 1, 6, oak.light);
  fillRect(c, 6, 11, 4, 1, oak.light);
  fillRect(c, 6, 12, 4, 1, oak.dark);
  for (const [x, w] of [[3, 4], [9, 4]] as const) fillRect(c, x, 14, w, 2, oak.base); // prettier-ignore
  fillRect(c, 4, 14, 8, 1, oak.light);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 6, 7, 4.2), oak.dark);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 7, 4), oak.light);
  // Rings in the wood, and the light on its edge.
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 5, 2.6), oak.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 4, 1.8), oak.light);
  for (let x = 4; x < 10; x++) setPixel(c, x, 1, oak.highlight);
  dab(c, [[2, 3], [3, 2], [6, 5], [7, 5]], oak.highlight); // prettier-ignore
  rimAround(c);
  return c;
}

/** 16×15: a round stool, a buttoned plum cushion on turned legs. */
function stool(): PixelCanvas {
  const c = createPixelCanvas(16, 15);
  const { oak } = ROOM;
  for (const [x, lean] of [
    [4, -1],
    [10, 1],
  ] as const) {
    // prettier-ignore
    for (let y = 6; y < 14; y++) {
      const at = x + (y > 10 ? lean : 0);
      setPixel(c, at, y, oak.light);
      setPixel(c, at + 1, y, oak.dark);
    }
  }
  fillRect(c, 5, 10, 6, 1, oak.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 5, 5.6, 3.4), PLUM.dark);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 4, 5.6, 3.2), PLUM.base);
  fillShape(c, (x, y) => insideEllipse(x, y, 7, 3.2, 3.6, 1.6), PLUM.light);
  setPixel(c, 8, 4, PLUM.dark);
  rimAround(c);
  return c;
}

/** A game of draughts, half played. */
function draughtsBoard(c: PixelCanvas): void {
  const { oak, walnut, linen } = ROOM;
  fillRect(c, 10, 3, 12, 8, oak.light);
  fillRect(c, 10, 3, 12, 1, oak.highlight);
  fillRect(c, 10, 10, 12, 1, walnut.outline);
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 10; x++) {
      const pale = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
      setPixel(c, 11 + x, 4 + y, pale ? SAND : walnut.dark);
    }
  }
  // Each side's men: red at the far side, white at the near one.
  // prettier-ignore
  dab(c, [[13, 4], [17, 4], [11, 6], [15, 6]], hexToRgba('#e05a58'));
  // prettier-ignore
  dab(c, [[13, 9], [17, 9], [19, 7]], linen.highlight);
}

/** A candle stuck in a green bottle, wax down its shoulders. */
function candle(c: PixelCanvas): void {
  const glass = {
    dark: hexToRgba('#2c5638'),
    base: hexToRgba('#4a8052'),
    light: hexToRgba('#86b878'),
  };
  fillRect(c, 13, 10, 6, 1, ROOM.walnut.dark); // its shade on the table
  fillRect(c, 14, 6, 4, 4, glass.base);
  fillRect(c, 14, 6, 1, 4, glass.light);
  fillRect(c, 17, 6, 1, 4, glass.dark);
  fillRect(c, 15, 2, 2, 4, ROOM.linen.light);
  dab(c, [[14, 6], [15, 6], [14, 7], [16, 6], [17, 7]], ROOM.linen.highlight); // prettier-ignore
  setPixel(c, 16, 3, ROOM.linen.dark);
}

/** 32×22 over 2×1: a walnut table, its ends clear for the bowls. */
function table(draughts: boolean): PixelCanvas {
  const c = createPixelCanvas(32, 22);
  const rng = rngFor(draughts ? 'draughts table' : 'inn table');
  for (const x of [3, 26]) {
    upright(c, x, 13, 3, 8, ROOM.walnut, rng);
    fillRect(c, x, 15, 3, 1, ROOM.walnut.highlight);
  }
  fillRect(c, 6, 17, 20, 1, ROOM.walnut.base);
  fillRect(c, 6, 18, 20, 1, ROOM.walnut.dark);
  for (let i = 0; i < 3; i++) board(c, 1, 3 + i * 3, 30, 3, ROOM.walnut, rng);
  fillRect(c, 1, 12, 30, 1, ROOM.walnut.base);
  fillRect(c, 1, 13, 30, 1, ROOM.walnut.outline);
  if (draughts) draughtsBoard(c);
  else candle(c);
  rimAround(c);
  if (!draughts) {
    setPixel(c, 15, 1, PALETTE.fire.bright);
    setPixel(c, 16, 1, PALETTE.fire.mid);
    setPixel(c, 15, 0, PALETTE.fire.mid);
  }
  return c;
}

/** 80×32 flat over 5×2: a wool rug: a plum border of little flowers, three medallions on brick red. */
function rug(): PixelCanvas {
  const c = createPixelCanvas(80, 32);
  const red = hexToRgba('#a8444a');
  const deep = hexToRgba('#953a43');
  const teal = hexToRgba('#3f7478');
  fillRect(c, 2, 1, 76, 30, PLUM.dark);
  fillRect(c, 3, 2, 74, 28, PLUM.base);
  fillRect(c, 8, 6, 64, 20, SAND);
  for (let y = 7; y < 25; y++) {
    for (let x = 9; x < 71; x++) setPixel(c, x, y, (x + y * 2) % 5 === 0 ? deep : red);
  }
  const diamond = (cx: number, cy: number, size: number, colour: Rgba, squash = 0.62): void =>
    fillShape(c, (x, y) => Math.abs(x - cx) * squash + Math.abs(y - cy) <= size, colour);
  for (let x = 7; x < 76; x += 6) {
    for (const y of [4, 27]) {
      diamond(x, y, 1, SAND, 1);
      setPixel(c, x, y, red);
    }
  }
  for (const x of [5, 74]) for (const y of [10, 15, 21]) diamond(x, y, 1, SAND, 1);
  for (const cx of [19.5, 39.5, 59.5]) {
    diamond(cx, 15.5, 7.5, SAND);
    diamond(cx, 15.5, 6.2, cx === 39.5 ? PLUM.base : teal);
    diamond(cx, 15.5, 3.6, SAND);
    diamond(cx, 15.5, 2.2, red);
  }
  for (const cx of [29.5, 49.5]) for (const y of [10, 21]) diamond(cx, y, 1.5, SAND, 1);
  for (let y = 2; y < 30; y += 2) {
    for (const x of [0, 1, 78, 79])
      setPixel(c, x, y, x === 0 || x === 79 ? hexToRgba('#c9a676') : SAND);
  }
  return c;
}

export function paintInnSeatingSprites(): SpriteSource[] {
  return [
    { key: 'armchair_right', frames: [armchair('right')] },
    { key: 'armchair_left', frames: [armchair('left')] },
    { key: 'inn_low_table', frames: [lowTable()] },
    { key: 'bar_stool', frames: [stool()] },
    { key: 'inn_table', frames: [table(false)] },
    { key: 'inn_table_draughts', frames: [table(true)] },
    { key: 'inn_rug', frames: [rug()] },
  ];
}
