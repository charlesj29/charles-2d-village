// The flower arch over the path into the village (three pieces side by side: a post either side, and
// the top, which you walk under). Painted as in summer
// (roses, green leaves); `seasonColours` turns the year with the maps below: wisteria in spring, red
// ivy in autumn, snow with berries in winter. A little lantern hangs in the middle and glows at night.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { paintLeafCrown, type Clump } from './foliage';
import { EAVE_LIGHTS_FRAME_COUNT, eaveLightsKey } from './paintEaveLights';
import { TILE_PX } from './paint';
import { PALETTE } from './palette';

export const ARCH_KEYS = { left: 'arch_left', top: 'arch_top', right: 'arch_right' } as const;
const WIDTH = TILE_PX * 3;
const HEIGHT = 50;

/**
 * The flowers' painted (summer) colours, each its own so the seasons can tell them apart: the roses,
 * and the sprays hanging under the top (leaves but for spring, when they are wisteria).
 */
export const ARCH_FLOWERS = {
  rose: '#f2607c',
  roseLight: '#ffa8b4',
  roseDark: '#b8344e',
  spray: '#58ac4c',
  sprayLight: '#86cc62',
  sprayDark: '#2f7436',
} as const;
const ROSE = hexToRgba(ARCH_FLOWERS.rose);
const ROSE_LIGHT = hexToRgba(ARCH_FLOWERS.roseLight);
const ROSE_DARK = hexToRgba(ARCH_FLOWERS.roseDark);
const SPRAY = hexToRgba(ARCH_FLOWERS.spray);
const SPRAY_LIGHT = hexToRgba(ARCH_FLOWERS.sprayLight);
const SPRAY_DARK = hexToRgba(ARCH_FLOWERS.sprayDark);

const MIDDLE = WIDTH / 2;
/** The top of the arch over each column: highest in the middle, coming down to the posts. */
const archY = (x: number): number => Math.round(8 + 9 * ((x + 0.5 - MIDDLE) / MIDDLE) ** 2);

/** One side (the left; the right is its mirror): two posts with slats crossing between them. */
function side(canvas: PixelCanvas, at: (x: number) => number): void {
  const wood = PALETTE.fence;
  const column = (
    x: number,
    y: number,
    width: number,
    tone: readonly [number, number, number, number],
  ): void => {
    for (let i = 0; i < width; i++) fillRect(canvas, at(x + i), y, 1, HEIGHT - y, tone);
  };
  for (const x of [2, 10]) {
    const top = archY(x) + 2;
    column(x, top, 5, wood.outline);
    for (let y = top; y < HEIGHT - 1; y++) {
      setPixel(canvas, at(x + 1), y, wood.light);
      setPixel(canvas, at(x + 2), y, wood.base);
      setPixel(canvas, at(x + 3), y, wood.dark);
    }
  }
  // Slats between the posts.
  for (let y = 22; y < HEIGHT - 4; y += 6) {
    fillRect(canvas, Math.min(at(7), at(9)), y, 3, 1, wood.light);
    fillRect(canvas, Math.min(at(7), at(9)), y + 1, 3, 1, wood.outline);
  }
}

/** The bent beam over the top. */
function beam(canvas: PixelCanvas): void {
  const wood = PALETTE.fence;
  for (let x = 1; x < WIDTH - 1; x++) {
    const y = archY(x);
    fillRect(canvas, x, y, 1, 6, wood.outline);
    setPixel(canvas, x, y + 1, wood.light);
    setPixel(canvas, x, y + 2, wood.base);
    setPixel(canvas, x, y + 3, wood.base);
    setPixel(canvas, x, y + 4, wood.dark);
  }
}

/** Leaves over the top and down the posts, thick on the shoulders. */
function climber(canvas: PixelCanvas): void {
  const rng = createRng(hashString(ARCH_KEYS.top));
  const clumps: Clump[] = [];
  for (let x = 3; x <= WIDTH - 3; x += 3.5) {
    const shoulder = Math.abs(x - MIDDLE) / MIDDLE;
    clumps.push({
      cx: x + rng.range(-0.6, 0.6),
      cy: archY(x) + rng.range(-0.8, 0.8),
      r: 3.1 + shoulder * 1.5 + rng.range(-0.3, 0.3),
    });
  }
  // Down the outer posts, winding from one side to the other; a bushy foot.
  const trail: readonly (readonly [x: number, y: number, r: number])[] = [
    [4, 20, 4],
    [8, 23, 3.4],
    [3.5, 27, 3],
    [7, 32, 2.6],
    [4, 37, 2.6],
    [3.5, 45.5, 3.4],
    [8, 46.5, 3],
    [12, 46.5, 2.6],
  ];
  for (const [x, y, r] of trail) {
    clumps.push({ cx: x, cy: y, r }, { cx: WIDTH - x, cy: y + rng.range(-1, 1), r });
  }
  clumps.sort((a, b) => a.cy - b.cy);
  paintLeafCrown(
    canvas,
    clumps,
    { cx: MIDDLE, cy: HEIGHT / 2, rx: WIDTH * 0.7, ry: HEIGHT * 0.7 },
    PALETTE.leafy,
  );
}

/** A spray hanging from the beam: two wide at the top, down to a point. */
function spray(canvas: PixelCanvas, x: number, length: number): void {
  const top = archY(x) + 5;
  for (let i = 0; i < length; i++) {
    const last = i >= length - 2;
    setPixel(canvas, x, top + i, last ? SPRAY_DARK : i % 2 === 0 ? SPRAY_LIGHT : SPRAY);
    if (!last) setPixel(canvas, x + 1, top + i, i % 2 === 0 ? SPRAY : SPRAY_DARK);
  }
}

/** A rose: a round head, lit at the top left, dark in its heart. */
function rose(canvas: PixelCanvas, x: number, y: number): void {
  fillRect(canvas, x, y, 3, 3, ROSE);
  fillRect(canvas, x, y, 2, 1, ROSE_LIGHT);
  setPixel(canvas, x, y + 1, ROSE_LIGHT);
  setPixel(canvas, x + 1, y + 1, ROSE_DARK);
  setPixel(canvas, x + 2, y + 2, ROSE_DARK);
}

const ROSES: readonly (readonly [x: number, y: number])[] = [
  [2, 13],
  [8, 9],
  [14, 6],
  [21, 5],
  [28, 7],
  [34, 7],
  [40, 11],
  [43, 17],
  [5, 19],
  [2, 25],
  [6, 30],
  [3, 36],
  [42, 23],
  [39, 29],
  [43, 34],
  [2, 43],
  [8, 45],
  [42, 44],
  [36, 46],
];
const SPRAYS: readonly (readonly [x: number, length: number])[] = [
  [13, 5],
  [16, 7],
  [19, 4],
  [27, 4],
  [30, 7],
  [33, 5],
];

/** The lantern on its chain, under the middle. */
function lantern(canvas: PixelCanvas): void {
  const iron = PALETTE.rock.outline;
  const x = MIDDLE - 2;
  const top = archY(MIDDLE) + 6;
  setPixel(canvas, MIDDLE - 1, top, iron);
  fillRect(canvas, x, top + 1, 4, 1, iron);
  fillRect(canvas, x - 1, top + 2, 6, 5, iron);
  fillRect(canvas, x, top + 2, 4, 2, PALETTE.lampShade);
  fillRect(canvas, x, top + 4, 4, 2, PALETTE.fire.bright);
}

/** The whole arch, before it is cut into its three pieces. */
export function paintArch(): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  side(canvas, (x) => x);
  side(canvas, (x) => WIDTH - 1 - x);
  beam(canvas);
  for (const [x, length] of SPRAYS) spray(canvas, x, length);
  climber(canvas);
  for (const [x, y] of ROSES) rose(canvas, x, y);
  lantern(canvas);
  return canvas;
}

function cut(canvas: PixelCanvas, left: number): PixelCanvas {
  const piece = createPixelCanvas(TILE_PX, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < TILE_PX; x++) setPixel(piece, x, y, getPixel(canvas, left + x, y));
  }
  return piece;
}

const BULBS = ['#ffd040', '#fff6d8', '#ff8a7a', '#fff6d8'].map((hex) => hexToRgba(hex));
/** Winter's string lights along the top and down the sides (two twinkling frames, like the eaves'). */
function bulbs(frame: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  const place = (x: number, y: number, n: number): void => {
    const bulb = BULBS[(n + frame) % BULBS.length];
    if (bulb) setPixel(canvas, x, y, bulb);
  };
  for (let x = 2, n = 0; x < WIDTH - 1; x += 3, n++) place(x, archY(x) + (n % 2), n);
  for (let y = 22, n = 0; y < HEIGHT - 4; y += 4, n++) {
    place(4 + (n % 2), y, n);
    place(WIDTH - 5 - (n % 2), y, n + 1);
  }
  return canvas;
}

export function paintFlowerArchSprites(): SpriteSource[] {
  const arch = paintArch();
  const lights = Array.from({ length: EAVE_LIGHTS_FRAME_COUNT }, (_, f) => bulbs(f));
  const pieces = [ARCH_KEYS.left, ARCH_KEYS.top, ARCH_KEYS.right];
  return [
    ...pieces.map((key, i) => ({ key, frames: [cut(arch, i * TILE_PX)] })),
    ...pieces.map((key, i) => ({
      key: eaveLightsKey(key),
      frames: lights.map((canvas) => cut(canvas, i * TILE_PX)),
    })),
  ];
}
