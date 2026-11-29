// The pasture's fittings: an open-fronted field shelter, two tiles deep (a back
// wall with a hay rack, a straw floor, and a roof on two front posts), where the
// animals come in the rain and sleep at night, and a long stone water trough
// (32×16 over 2×1). Light from the top-left, like everything else.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse } from './paint';
import { PALETTE } from './palette';

export const FIELD_SHELTER_KEY = 'field_shelter';
/** Its straw floor, and its roof on the front posts (the animals stand in between). */
export const SHELTER_FLOOR_KEY = 'shelter_floor';
export const SHELTER_FRONT_KEY = 'shelter_front';
export const PASTURE_TROUGH_KEY = 'pasture_trough';
/** Fresh hay heaped over the rack (drawn on the shelter while there is some). */
export const FRESH_HAY_KEY = 'fresh_hay';

const O = PALETTE.wall.outline;

/** The back wall with the hay rack (48×34 over 3×1; the roof in front hides its top). */
function fieldShelter(): PixelCanvas {
  const c = createPixelCanvas(48, 34);
  const wood = PALETTE.dock;
  fillRect(c, 0, 0, 48, 34, O);
  fillRect(c, 1, 1, 46, 32, wood.dark);
  for (let x = 4; x < 46; x += 5) fillRect(c, x, 1, 1, 32, wood.outline);
  // The hay rack: slats over a heap of hay.
  fillRect(c, 6, 18, 36, 9, PALETTE.thatch.base);
  for (let x = 6; x < 42; x += 2) setPixel(c, x, 18, PALETTE.thatch.light);
  fillRect(c, 5, 17, 38, 1, wood.light);
  fillRect(c, 5, 27, 38, 1, wood.light);
  for (let x = 7; x < 42; x += 4) fillRect(c, x, 17, 1, 11, wood.base);
  return c;
}

/** The floor the animals stand on: trodden earth strewn with straw, in the roof's shade (52×16). */
function shelterFloor(): PixelCanvas {
  const c = createPixelCanvas(52, 16);
  const straw = PALETTE.thatch;
  fillRect(c, 0, 0, 52, 15, PALETTE.dock.base);
  fillRect(c, 0, 0, 52, 5, PALETTE.dock.dark);
  for (let i = 0; i < 34; i++) {
    const x = 2 + ((i * 17) % 46);
    const y = 1 + ((i * 7) % 13);
    fillRect(c, x, y, 3, 1, y < 5 ? straw.dark : i % 3 ? straw.base : straw.light);
  }
  return c;
}

/** The roof on its two front posts (56×50): drawn in front of whoever stands under it. */
function shelterFront(): PixelCanvas {
  const c = createPixelCanvas(56, 50);
  const wood = PALETTE.dock;
  const roof = PALETTE.bark;
  for (const x of [0, 52]) {
    fillRect(c, x, 18, 4, 32, O);
    fillRect(c, x + 1, 18, 2, 31, wood.base);
    fillRect(c, x + 1, 18, 1, 31, wood.light);
  }
  for (let y = 0; y < 21; y++) {
    const inset = Math.max(0, 4 - y);
    fillRect(c, inset, y, 56 - inset * 2, 1, O);
    if (y === 0 || y === 20) continue;
    const tone = y % 4 === 0 ? roof.dark : y < 7 ? roof.light : roof.base;
    fillRect(c, inset + 1, y, 54 - inset * 2, 1, tone);
    // Shingles: staggered seams, row by row.
    if (y % 4 !== 0) {
      for (let x = 4 + (Math.floor(y / 4) % 2) * 4; x < 52; x += 8) setPixel(c, x, y, roof.dark);
    }
  }
  // The beam along the front edge.
  fillRect(c, 1, 18, 54, 2, wood.base);
  fillRect(c, 1, 18, 54, 1, wood.light);
  return c;
}

function pastureTrough(): PixelCanvas {
  const c = createPixelCanvas(32, 16);
  const stone = PALETTE.rock;
  fillShape(c, (x, y) => insideEllipse(x, y, 16, 9, 15, 6), stone.base, stone.outline);
  fillShape(c, (x, y) => insideEllipse(x, y, 16, 8.4, 12, 3.4), PALETTE.lakeShallow.base);
  fillRect(c, 9, 7, 6, 1, PALETTE.lakeShallow.light);
  setPixel(c, 10, 7, PALETTE.lakeShallow.highlight);
  fillRect(c, 4, 13, 24, 1, stone.dark);
  return c;
}

function freshHay(): PixelCanvas {
  const c = createPixelCanvas(38, 10);
  const hay = PALETTE.thatch;
  for (const [cx, rx] of [
    [8, 8],
    [19, 9],
    [30, 8],
  ] as const) {
    fillShape(c, (x, y) => insideEllipse(x, y, cx, 8, rx, 7), hay.light, hay.dark);
  }
  for (let x = 3; x < 36; x += 3) {
    setPixel(c, x, 6 + (x % 2), hay.base);
    setPixel(c, x + 1, 5 + (x % 3), hay.base);
  }
  return c;
}

export function paintPastureSprites(): SpriteSource[] {
  return [
    { key: FIELD_SHELTER_KEY, frames: [fieldShelter()] },
    { key: SHELTER_FLOOR_KEY, frames: [shelterFloor()] },
    { key: SHELTER_FRONT_KEY, frames: [shelterFront()] },
    { key: PASTURE_TROUGH_KEY, frames: [pastureTrough()] },
    { key: FRESH_HAY_KEY, frames: [freshHay()] },
  ];
}
