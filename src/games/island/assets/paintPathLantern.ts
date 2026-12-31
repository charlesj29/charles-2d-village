// The small stone lantern beside the village paths: knee high, a pointed cap over a lamp box with a
// window all round, on a short foot. (The tall one by the hot spring is in `paintHotSpring.ts`.)
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  fillRect,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { rimAround } from './timber';

export const PATH_LANTERN_KEY = 'path_lantern';
export const PATH_LANTERN_SPRITE = { width: 12, height: 16 } as const;

function pathLantern(): PixelCanvas {
  const c = createPixelCanvas(PATH_LANTERN_SPRITE.width, PATH_LANTERN_SPRITE.height);
  const { rock: stone, cabin } = PALETTE;
  // The foot, wider on the ground, and the neck.
  fillRect(c, 2, 13, 8, 1, stone.light);
  fillRect(c, 2, 14, 8, 1, stone.base);
  fillRect(c, 7, 14, 3, 1, stone.dark);
  fillRect(c, 4, 11, 4, 2, stone.base);
  setPixel(c, 4, 11, stone.light);
  fillRect(c, 7, 11, 1, 2, stone.dark);
  // The lamp box: window glass (so it glows at night) between two posts, on a ledge.
  fillRect(c, 2, 10, 8, 1, stone.light);
  fillRect(c, 7, 10, 3, 1, stone.base);
  fillRect(c, 3, 6, 6, 4, stone.dark);
  fillRect(c, 3, 6, 1, 4, stone.light);
  fillRect(c, 4, 6, 4, 4, cabin.glass);
  setPixel(c, 4, 6, cabin.shine);
  setPixel(c, 5, 7, cabin.shine);
  // The cap: a knob, then a roof that sweeps out to tipped eaves, moss on its shady side.
  setPixel(c, 5, 1, stone.highlight);
  setPixel(c, 6, 1, stone.base);
  fillRect(c, 4, 2, 4, 1, stone.light);
  fillRect(c, 3, 3, 6, 1, stone.light);
  fillRect(c, 2, 4, 8, 1, stone.base);
  fillRect(c, 1, 5, 10, 1, stone.dark);
  setPixel(c, 1, 4, stone.light);
  setPixel(c, 10, 4, stone.dark);
  fillRect(c, 4, 2, 2, 1, stone.highlight);
  fillRect(c, 3, 3, 2, 1, stone.highlight);
  for (const [x, y] of [
    [8, 3],
    [8, 4],
    [9, 4],
  ] as const) {
    setPixel(c, x, y, PALETTE.moss.base);
  }
  rimAround(c);
  return c;
}

export function paintPathLanternSprites(): SpriteSource[] {
  return [{ key: PATH_LANTERN_KEY, frames: [pathLantern()] }];
}
