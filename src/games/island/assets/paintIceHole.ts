// A hole cut in the frozen lake for fishing through (render/PlayerFishing): dark water in a
// rough round rim of broken ice, a glint on the water.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const ICE_HOLE_KEY = 'ice_hole';

// prettier-ignore
const HOLE = [
  '..rrrrrrrr..',
  '.rddddddddr.',
  'rddkkkkkkddr',
  'rdkkkgkkkkdr',
  'rdkkkkkkkkdr',
  '.rddkkkkddr.',
  '..rrrrrrrr..',
];

const COLOURS = {
  r: hexToRgba('#eef6fb'), // the broken ice round it
  d: hexToRgba('#3a5f7c'), // the water, lit at its edge
  k: hexToRgba('#24425c'), // deep down
  g: hexToRgba('#9cc4dc'), // a glint
};

export function paintIceHoleSprites(): SpriteSource[] {
  const canvas = createPixelCanvas(HOLE[0]?.length ?? 0, HOLE.length);
  stamp(canvas, 0, 0, HOLE, COLOURS);
  return [{ key: ICE_HOLE_KEY, frames: [canvas] }];
}
