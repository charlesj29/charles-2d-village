// A small lantern carried by its loop handle: the villagers take one when they're out after dark
// (render/VillagerLanterns). It shines by itself, and its glow on the ground is the night owl's
// (`CHORE_KEYS.lanternGlow`).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const HAND_LANTERN_KEY = 'chore_hand_lantern';

const COLOURS = {
  o: hexToRgba('#3a2a22'), // outline and handle
  k: hexToRgba('#5a5a64'), // frame
  y: hexToRgba('#ffd860'), // light
  Y: hexToRgba('#fff2b0'), // the flame, brightest
} as const;

// prettier-ignore
const LANTERN = [
  '.ooo.',
  '.o.o.',
  'okkko',
  'oyYyo',
  'oyyyo',
  'okkko',
  '.ooo.',
];

function lantern(): PixelCanvas {
  const canvas = createPixelCanvas(LANTERN[0]?.length ?? 0, LANTERN.length);
  stamp(canvas, 0, 0, LANTERN, COLOURS);
  return canvas;
}

export function paintHandLanternSprites(): SpriteSource[] {
  return [{ key: HAND_LANTERN_KEY, frames: [lantern()] }];
}
