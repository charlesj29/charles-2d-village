// In the chicken run: a wooden gate (a fence tile; the rails of the fence
// beside it run up to its posts), a feed trough full of grain, a water dish
// and a patch of straw, and the grain Old Tom scatters by the trough. 16×16 each. Light from the top-left, like everything else.
import { createRng, hashString } from '@/shared/engine/random';
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { PALETTE } from './palette';
import { rimAround, upright } from './timber';

export const PASTURE_GATE_KEY = 'pasture_gate';
export const PASTURE_GATE_OPEN_KEY = 'pasture_swung_gate';

const GRAIN = hexToRgba('#e8c46a');
const GRAIN_DARK = hexToRgba('#b8903e');

/** The gate's two posts, capped like the fence's (their backs to the tile's sides). */
function gatePosts(c: PixelCanvas): void {
  const { outline, dark, base, highlight } = PALETTE.fence;
  for (const x of [0, 14]) {
    fillRect(c, x, 2, 2, 13, base);
    fillRect(c, x, 1, 2, 2, highlight);
    fillRect(c, x, 3, 2, 1, dark);
    fillRect(c, x + 1, 4, 1, 11, dark);
    fillRect(c, x, 15, 2, 1, outline);
  }
}

/** A plank gate between two posts, braced corner to corner, on iron hinges, with a latch. */
function gate(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const { outline, dark, light, highlight } = PALETTE.fence;
  const iron = PALETTE.charcoal;
  const rng = createRng(hashString('gate'));
  for (const x of [2, 5, 8, 11]) upright(c, x, 4, 3, 10, PALETTE.fence, rng);
  // A brace from the hinge's foot to the top of the latch side, then two bars across.
  for (let i = 0; i < 10; i++) {
    const y = 11 - Math.floor(i * 0.55);
    setPixel(c, 3 + i, y, highlight);
    setPixel(c, 3 + i, y + 1, outline);
  }
  for (const y of [5, 12]) {
    fillRect(c, 2, y, 12, 1, light);
    fillRect(c, 2, y + 1, 12, 1, dark);
  }
  gatePosts(c);
  for (const y of [5, 12]) fillRect(c, 1, y, 3, 1, iron.base);
  fillRect(c, 12, 8, 3, 1, iron.base);
  setPixel(c, 12, 9, iron.light);
  rimAround(c);
  return c;
}

/** The same gate swung open (inwards): its posts, and the gate seen edge on. */
function gateOpen(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const rng = createRng(hashString('gate open'));
  upright(c, 2, 0, 2, 12, PALETTE.fence, rng);
  gatePosts(c);
  rimAround(c);
  return c;
}

/** A low wooden trough heaped with grain (seen from above, a little from the front). */
function feedTrough(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const wood = PALETTE.dock;
  fillRect(c, 1, 6, 14, 7, wood.outline);
  fillRect(c, 2, 7, 12, 5, wood.base);
  fillRect(c, 2, 11, 12, 1, wood.dark);
  fillRect(c, 3, 7, 10, 3, GRAIN);
  for (const [x, y] of [
    [4, 8],
    [7, 7],
    [9, 9],
    [11, 8],
  ] as const) {
    setPixel(c, x, y, GRAIN_DARK);
  }
  // A few grains spilled on the ground in front.
  for (const [x, y] of [
    [3, 14],
    [8, 14],
    [12, 13],
  ] as const) {
    setPixel(c, x, y, GRAIN);
  }
  return c;
}

/** A round stone dish of water with a glint. */
function waterDish(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const stone = PALETTE.rock;
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 10, 6, 4), stone.base, stone.outline);
  fillShape(c, (x, y) => insideEllipse(x, y, 8, 9.6, 4.4, 2.6), PALETTE.lakeShallow.base);
  setPixel(c, 6, 9, PALETTE.lakeShallow.highlight);
  setPixel(c, 7, 9, PALETTE.lakeShallow.light);
  fillRect(c, 4, 13, 8, 1, stone.dark);
  return c;
}

/** Loose straw scattered on the ground. */
function strawPatch(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const straw = PALETTE.thatch;
  const strands: readonly (readonly [number, number, number, number])[] = [
    [2, 6, 4, 1],
    [6, 4, 3, 1],
    [9, 7, 5, 1],
    [3, 10, 5, 1],
    [8, 11, 4, 1],
    [11, 4, 3, 1],
    [5, 13, 4, 1],
  ];
  strands.forEach(([x, y, w, h], i) => fillRect(c, x, y, w, h, i % 2 ? straw.base : straw.light));
  for (const [x, y] of [
    [5, 7],
    [12, 9],
    [7, 9],
    [10, 13],
  ] as const) {
    setPixel(c, x, y, straw.dark);
  }
  return c;
}

/** Grain scattered on the ground (Old Tom feeding the hens). */
export const GRAIN_KEY = 'grain_scatter';

function grain(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const spots: readonly (readonly [number, number])[] = [
    [3, 5],
    [6, 3],
    [9, 6],
    [12, 4],
    [4, 9],
    [7, 8],
    [10, 10],
    [13, 8],
    [5, 12],
    [8, 13],
    [11, 12],
    [2, 7],
    [14, 11],
    [6, 10],
  ];
  spots.forEach(([x, y], i) => setPixel(c, x, y, i % 3 === 0 ? GRAIN_DARK : GRAIN));
  return c;
}

export function paintRunPropSprites(): SpriteSource[] {
  return [
    { key: 'fence_gate', frames: [gate()] },
    { key: PASTURE_GATE_KEY, frames: [gate()] },
    { key: PASTURE_GATE_OPEN_KEY, frames: [gateOpen()] },
    { key: 'feed_trough', frames: [feedTrough()] },
    { key: 'water_dish', frames: [waterDish()] },
    { key: 'straw_patch', frames: [strawPatch()] },
    { key: GRAIN_KEY, frames: [grain()] },
  ];
}
