// The bakery's wood-fired oven: a limewashed dome over a brick mouth full of flames, on a fieldstone
// base stacked with firewood; the worn terracotta tiles before it, and its light on the floor.
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { BREAD_COLOURS, BREADS } from './bakeryBreads';
import { brickwork, stoneWall } from './masonry';
import { fillShape, insideEllipse, stamp } from './paint';
import { PALETTE } from './palette';
import { paintFireLogs, paintFlames } from './paintFlames';
import { INSIDE, ROOM, rngFor } from './roomTones';
import { board, rimAround, upright } from './timber';

const BRICK = {
  joint: hexToRgba('#8a4a38'),
  dark: hexToRgba('#a5523a'),
  base: hexToRgba('#bf6a4a'),
  light: hexToRgba('#d98a66'),
} as const;
/** Limewash, from where the light falls to the shaded side. */
const LIME = ['#fffaf0', '#fbf0de', '#efdfc6', '#dcc7a9', '#c2a98b'].map((h) => hexToRgba(h));

const DOME = { cx: 31, cy: 29, rx: 29, ry: 23 } as const;
const MOUTH = { cx: 31, bottom: 27, rx: 12, ry: 15 } as const;
const ARCH = 4;
/** The stone shelf before the mouth. */
const SLAB_TOP = 27;

const inDome = (x: number, y: number): boolean =>
  y < SLAB_TOP && insideEllipse(x, y, DOME.cx, DOME.cy, DOME.rx - 1, DOME.ry - 1);
const inArch = (x: number, y: number, more: number): boolean =>
  y < SLAB_TOP &&
  insideEllipse(x, y, MOUTH.cx, MOUTH.bottom, MOUTH.rx + more, MOUTH.ry + more * 0.8);

/** The dome, shaded round, some bricks showing where the limewash has worn off. */
function dome(c: PixelCanvas): void {
  for (let y = 0; y < SLAB_TOP; y++) {
    for (let x = 0; x < 64; x++) {
      if (!inDome(x, y)) continue;
      const nx = (x + 0.5 - DOME.cx) / DOME.rx;
      const ny = (y + 0.5 - DOME.cy) / DOME.ry;
      const shade = 1.7 + nx * 2 + ny * 1.1 + ((x + y) % 2 === 0 ? 0.18 : -0.18);
      const tone = LIME[Math.max(0, Math.min(LIME.length - 1, Math.round(shade)))];
      if (tone) setPixel(c, x, y, tone);
    }
  }
  for (const [x, y] of [
    [9, 19],
    [12, 16],
    [46, 11],
    [50, 14],
    [52, 22],
  ] as const) {
    // prettier-ignore
    fillRect(c, x, y, 4, 2, BRICK.base);
    fillRect(c, x, y, 4, 1, BRICK.light);
    fillRect(c, x, y + 2, 4, 1, BRICK.joint);
  }
}

/** Bricks set on end round a sooty hole, the wall inside it lit by the fire. */
function mouth(c: PixelCanvas): void {
  for (let y = 0; y < SLAB_TOP; y++) {
    for (let x = 0; x < 64; x++) {
      if (!inArch(x, y, ARCH) || inArch(x, y, 0)) continue;
      const turn = Math.atan2(MOUTH.bottom - y, x + 0.5 - MOUTH.cx) / Math.PI;
      const joint = Math.floor(turn * 33) % 3 === 0;
      const ring = inArch(x, y, 1) ? BRICK.dark : inArch(x, y, ARCH - 1) ? BRICK.base : BRICK.light;
      setPixel(c, x, y, joint ? BRICK.joint : ring);
    }
  }
  fillShape(c, (x, y) => inArch(x, y, 0), INSIDE.soot);
  fillShape(c, (x, y) => y > 15 && insideEllipse(x, y, MOUTH.cx, 27, 10, 11), hexToRgba('#4a281c'));
  fillShape(c, (x, y) => y > 18 && insideEllipse(x, y, MOUTH.cx, 27, 9, 7), hexToRgba('#7a3622'));
}

/** The arch in the base, stacked with split logs, their cut ends out. */
function logStore(c: PixelCanvas): void {
  const inside = (x: number, y: number, grow: number): boolean =>
    y < 47 && y >= 33 && insideEllipse(x, y, 31, 46, 13 + grow, 11.5 + grow);
  fillShape(c, (x, y) => inside(x, y, 2), ROOM.hearth.light);
  for (let y = 33; y < 47; y++) {
    for (let x = 0; x < 64; x++) {
      const turn = Math.atan2(46 - y, x + 0.5 - 31) / Math.PI;
      if (inside(x, y, 2) && Math.floor(turn * 24) % 3 === 0) setPixel(c, x, y, ROOM.hearth.dark);
    }
  }
  fillShape(c, (x, y) => inside(x, y, 0), INSIDE.soot);
  const wood = PALETTE.heartwood;
  const log = { o: PALETTE.bark.dark, l: wood.light, b: wood.base, d: wood.dark };
  // prettier-ignore
  for (const [x, y] of [[19, 42], [24, 42], [29, 42], [34, 42], [39, 42], [22, 38], [27, 38], [32, 38], [37, 38], [29, 35]] as const) {
    stamp(c, x, y, ['.oo..', 'olbo.', 'oldbo', 'obbbo', '.ooo.'], log);
  }
}

/** 64×48 over 4×1. */
export function paintOven(frame: number): PixelCanvas {
  const c = createPixelCanvas(64, 48);
  const rng = rngFor('oven');
  brickwork(c, { left: 23, right: 39, top: 0, bottom: 11 }, 'oven chimney');
  dome(c);
  mouth(c);
  const fire = { cx: MOUTH.cx, foot: SLAB_TOP - 2, half: 9, tall: 11 };
  paintFlames(c, frame, fire, (x, y) => inArch(x, y, -1));
  paintFireLogs(c, frame, 22, 39, SLAB_TOP - 2);
  // The base, and the slab over it, worn pale where the bread slides out.
  stoneWall(c, { left: 2, right: 60, top: 31, bottom: 46 }, 'oven base');
  logStore(c);
  const slab = ROOM.hearth;
  fillRect(c, 1, SLAB_TOP, 62, 4, slab.light);
  fillRect(c, 1, SLAB_TOP, 62, 1, slab.highlight);
  fillRect(c, 1, SLAB_TOP + 3, 62, 1, slab.dark);
  fillRect(c, 2, SLAB_TOP + 4, 59, 1, slab.outline);
  for (const x of [17, 45]) fillRect(c, x, SLAB_TOP, 1, 4, slab.dark);
  fillRect(c, 22, SLAB_TOP + 1, 16, 1, slab.highlight);
  // The long wooden peel leaning beside it.
  upright(c, 58, 13, 2, 33, ROOM.oak, rng);
  board(c, 56, 3, 6, 10, ROOM.oak, rng);
  fillRect(c, 56, 3, 1, 10, ROOM.oak.highlight);
  rimAround(c);
  // Fresh from the oven, cooling on the slab.
  stamp(c, 1, SLAB_TOP - 5, BREADS.round, BREAD_COLOURS);
  stamp(c, 9, SLAB_TOP - 3, BREADS.bun, BREAD_COLOURS);
  return c;
}

/** 64×16 flat over 4×1: worn terracotta tiles before the oven, a little ash by the middle. */
export function paintOvenHearth(): PixelCanvas {
  const c = createPixelCanvas(64, 16);
  const rng = rngFor('oven hearth');
  fillRect(c, 0, 0, 64, 15, hexToRgba('#8a5440'));
  const clays = ['#c9744e', '#bd6644', '#d3835a', '#b45f42'].map((h) => hexToRgba(h));
  for (let row = 0; row < 2; row++) {
    for (let x = row === 0 ? 1 : -3; x < 63; x += 8) {
      const from = Math.max(1, x);
      const width = Math.min(63, x + 7) - from;
      const clay = clays[rng.int(0, clays.length - 1)];
      if (width <= 0 || !clay) continue;
      const top = 1 + row * 7;
      fillRect(c, from, top, width, 6, clay);
      fillRect(c, from, top, width, 1, hexToRgba('#e6a07a'));
      fillRect(c, from, top + 5, width, 1, hexToRgba('#a1553a'));
      setPixel(c, from + rng.int(1, Math.max(1, width - 2)), top + 3, hexToRgba('#e6a07a'));
    }
  }
  // prettier-ignore
  for (const [x, y] of [[24, 3], [27, 5], [33, 2], [36, 4], [40, 3], [30, 9], [28, 2], [35, 6]] as const) {
    setPixel(c, x, y, ROOM.hearth.highlight);
  }
  return c;
}

/** 64×40: the fire's light on the floor before the oven: warm rings, dithered at the rim. */
export function paintOvenGlow(): PixelCanvas {
  const c = createPixelCanvas(64, 40);
  const rings = [18, 34, 52, 72];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 64; x++) {
      const d = Math.hypot((x + 0.5 - 32) / 31, (y + 0.5) / 38);
      if (d >= 1) continue;
      const at = (1 - d) * rings.length;
      // (Between two rings, a checkerboard of both.)
      const ring = Math.floor(at + ((x + y) % 2 === 0 ? 0.25 : -0.25));
      const alpha = rings[Math.min(rings.length - 1, ring)];
      if (alpha !== undefined) setPixel(c, x, y, hexToRgba('#ffab4c', alpha));
    }
  }
  return c;
}
