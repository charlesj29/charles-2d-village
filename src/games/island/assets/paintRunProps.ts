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
import { insideEllipse } from './paint';
import { PALETTE } from './palette';
import { board, rimAround, upright } from './timber';

export const PASTURE_GATE_KEY = 'pasture_gate';
export const PASTURE_GATE_OPEN_KEY = 'pasture_swung_gate';

const GRAIN = hexToRgba('#e8c46a');
const GRAIN_LIGHT = hexToRgba('#fbe6a0');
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

/** A low trough of boards on two feet, heaped with grain, a few grains spilled in front. */
function feedTrough(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const rng = createRng(hashString('feed trough'));
  const wood = PALETTE.dock;
  fillRect(c, 2, 6, 12, 1, wood.dark);
  for (let x = 2; x < 14; x++) {
    const heap = Math.round(Math.sin(((x - 1.5) / 12) * Math.PI) * 2);
    fillRect(c, x, 7 - heap, 1, heap + 2, GRAIN);
    if (x % 3 !== 0) setPixel(c, x, 8 - rng.int(0, heap + 1), GRAIN_DARK);
    if (x % 4 === 0) setPixel(c, x, 7 - heap, GRAIN_LIGHT);
  }
  board(c, 1, 9, 14, 3, wood, rng);
  for (const x of [1, 13]) fillRect(c, x, 6, 2, 7, wood.light);
  for (const x of [2, 14]) fillRect(c, x, 7, 1, 6, wood.dark);
  rimAround(c);
  for (const [x, y] of [[4, 14], [9, 14], [12, 15]] as const) setPixel(c, x, y, GRAIN); // prettier-ignore
  return c;
}

/** A round stone bowl of water, its brim worn smooth, a glint on the water. */
function waterDish(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const stone = PALETTE.rock;
  const water = PALETTE.lakeShallow;
  for (let y = 4; y < 15; y++) {
    for (let x = 1; x < 15; x++) {
      if (insideEllipse(x, y, 7.5, 10, 6, 4)) setPixel(c, x, y, x > 10 ? stone.dark : stone.base);
      if (!insideEllipse(x, y, 7.5, 8.6, 6, 3.3)) continue;
      setPixel(c, x, y, x + y < 14 ? stone.highlight : stone.light);
      if (insideEllipse(x, y, 7.5, 8.7, 4.4, 2)) setPixel(c, x, y, y < 8 ? water.dark : water.base);
    }
  }
  fillRect(c, 5, 8, 3, 1, water.highlight);
  setPixel(c, 9, 9, water.light);
  rimAround(c);
  return c;
}

/** Loose straw scattered on the ground, thickest in the middle. */
function strawPatch(): PixelCanvas {
  const c = createPixelCanvas(16, 16);
  const rng = createRng(hashString('straw patch'));
  const straw = PALETTE.thatch;
  for (let i = 0; i < 26; i++) {
    const x = 1 + Math.floor((rng.int(0, 11) + rng.int(0, 11)) / 2);
    const y = 3 + Math.floor((rng.int(0, 10) + rng.int(0, 10)) / 2);
    const colour = rng.pick([straw.dark, straw.base, straw.light, straw.light, straw.highlight]);
    const rise = rng.pick([-1, 0, 0, 1]);
    for (let n = 0; n < 4; n++) setPixel(c, x + n, y + (n > 1 ? rise : 0), colour);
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
