// The pasture's fittings: an open-fronted field shelter (48×40 over a 3×1
// footprint; its roof rises above) with a hay rack along its back wall, where
// the animals come in the rain and sleep at night, and a long stone water
// trough (32×16 over 2×1). Light from the top-left, like everything else.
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
export const PASTURE_TROUGH_KEY = 'pasture_trough';
/** Fresh hay heaped over the rack (drawn on the shelter while there is some). */
export const FRESH_HAY_KEY = 'fresh_hay';

const O = PALETTE.wall.outline;

function fieldShelter(): PixelCanvas {
  const c = createPixelCanvas(48, 40);
  const wood = PALETTE.dock;
  const roof = PALETTE.bark;
  // The back wall: planks, darker inside the shelter.
  fillRect(c, 1, 14, 46, 25, O);
  fillRect(c, 2, 15, 44, 23, wood.dark);
  for (let x = 5; x < 46; x += 5) fillRect(c, x, 15, 1, 23, wood.outline);
  // The hay rack: slats over a heap of hay.
  fillRect(c, 6, 22, 36, 9, PALETTE.thatch.base);
  for (let x = 6; x < 42; x += 2) setPixel(c, x, 22, PALETTE.thatch.light);
  fillRect(c, 5, 21, 38, 1, wood.light);
  fillRect(c, 5, 31, 38, 1, wood.light);
  for (let x = 7; x < 42; x += 4) fillRect(c, x, 21, 1, 11, wood.base);
  // The two front posts.
  for (const x of [2, 43]) {
    fillRect(c, x - 1, 14, 5, 26, O);
    fillRect(c, x, 14, 3, 25, wood.base);
    fillRect(c, x, 14, 1, 25, wood.light);
  }
  // A lean-to roof of shingles, sloping down to the front.
  for (let y = 4; y < 16; y++) {
    const inset = Math.max(0, 4 - (y - 4));
    fillRect(c, inset, y, 48 - inset * 2, 1, O);
    if (y < 15) {
      const tone = (y - 4) % 3 === 2 ? roof.dark : y < 7 ? roof.light : roof.base;
      fillRect(c, inset + 1, y, 46 - inset * 2, 1, tone);
    }
  }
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
    { key: PASTURE_TROUGH_KEY, frames: [pastureTrough()] },
    { key: FRESH_HAY_KEY, frames: [freshHay()] },
  ];
}
