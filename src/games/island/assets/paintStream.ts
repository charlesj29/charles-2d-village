// The brook's standing parts in the atlas (see `carveStream.ts`): the stones round its spring and the
// footbridge. Its water and banks are painted for each island as one picture (`paintBrook.ts`). Pure.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, fillRect, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { PALETTE } from './palette';
import { mirrored, paintFootbridge, paintFootbridgeAcross, paintSpring } from './paintStreamParts';

/** The spring, by the side the brook leaves it. */
export const brookSpringKey = (opensTo: 'e' | 'w'): string => `brook_spring_${opensTo}`;
/** The footbridge, by the way its deck runs (across the brook: the trail's way). */
export const footbridgeKey = (deck: 'ns' | 'ew'): string => `footbridge_${deck}`;

/** A plain tile of water: what one tile of brook measures (the prompt over it needs a size). */
const BROOK_TILE_KEY = 'brook_tile';

function waterTile(): PixelCanvas {
  const canvas = createPixelCanvas(16, 16);
  fillRect(canvas, 0, 0, 16, 16, PALETTE.lakeWater.base);
  return canvas;
}

export function paintStreamSprites(): SpriteSource[] {
  const spring = paintSpring();
  return [
    { key: BROOK_TILE_KEY, frames: [waterTile()] },
    { key: brookSpringKey('w'), frames: [spring] },
    { key: brookSpringKey('e'), frames: [mirrored(spring)] },
    { key: footbridgeKey('ns'), frames: [paintFootbridge()] },
    { key: footbridgeKey('ew'), frames: [paintFootbridgeAcross()] },
  ];
}
