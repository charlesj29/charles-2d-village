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

export const PATH_LANTERN_KEY = 'path_lantern';
export const PATH_LANTERN_SPRITE = { width: 12, height: 16 } as const;

function pathLantern(): PixelCanvas {
  const c = createPixelCanvas(PATH_LANTERN_SPRITE.width, PATH_LANTERN_SPRITE.height);
  const { rock: stone, cabin } = PALETTE;
  // The cap: a knob, then wider and wider, its eaves tipped up at the ends.
  fillRect(c, 5, 0, 2, 2, stone.outline);
  fillRect(c, 3, 2, 6, 1, stone.outline);
  fillRect(c, 4, 3, 4, 1, stone.highlight);
  setPixel(c, 3, 3, stone.outline);
  setPixel(c, 8, 3, stone.outline);
  fillRect(c, 2, 4, 8, 1, stone.light);
  setPixel(c, 9, 4, stone.base);
  setPixel(c, 1, 4, stone.outline);
  setPixel(c, 10, 4, stone.outline);
  setPixel(c, 0, 4, stone.outline);
  setPixel(c, 11, 4, stone.outline);
  fillRect(c, 1, 5, 10, 1, stone.outline);
  // The lamp box: window glass (so it glows at night) between two posts.
  fillRect(c, 2, 6, 8, 5, stone.outline);
  fillRect(c, 3, 6, 1, 4, stone.base);
  fillRect(c, 8, 6, 1, 4, stone.dark);
  fillRect(c, 4, 6, 4, 4, cabin.glass);
  setPixel(c, 4, 6, cabin.shine);
  setPixel(c, 5, 7, cabin.shine);
  // The foot, wider on the ground.
  fillRect(c, 3, 11, 6, 2, stone.outline);
  fillRect(c, 4, 11, 3, 2, stone.base);
  setPixel(c, 7, 11, stone.dark);
  setPixel(c, 7, 12, stone.dark);
  fillRect(c, 1, 13, 10, 3, stone.outline);
  fillRect(c, 2, 13, 8, 1, stone.light);
  fillRect(c, 2, 14, 7, 1, stone.base);
  setPixel(c, 9, 14, stone.dark);
  return c;
}

export function paintPathLanternSprites(): SpriteSource[] {
  return [{ key: PATH_LANTERN_KEY, frames: [pathLantern()] }];
}
