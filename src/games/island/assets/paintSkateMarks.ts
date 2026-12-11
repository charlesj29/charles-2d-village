// Skate marks on the frozen lake (render/SkateMarks): a short pale scratch the blades leave, along
// the way they glide (across, up and down, or either diagonal), in three frames as it fades.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const SKATE_MARK_KEYS = {
  across: 'skate_mark_across',
  along: 'skate_mark_along',
  /** Down to the right (or up to the left). */
  falling: 'skate_mark_falling',
  /** Up to the right (or down to the left). */
  rising: 'skate_mark_rising',
} as const;
export type SkateMarkWay = keyof typeof SKATE_MARK_KEYS;
export const SKATE_MARK_FRAME_COUNT = 3;

/** Fresh to nearly gone: the scratch's pale white, settling back into the ice. */
const SHADES: readonly string[] = ['#eef6fb', '#d8e8f1', '#c3d9e7'];

// prettier-ignore
const SHAPES: Readonly<Record<SkateMarkWay, readonly string[]>> = {
  across: ['sss'],
  along: ['s', 's', 's'],
  falling: ['s..', '.s.', '..s'],
  rising: ['..s', '.s.', 's..'],
};

function mark(rows: readonly string[], shade: string): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(canvas, 0, 0, rows, { s: hexToRgba(shade) });
  return canvas;
}

export function paintSkateMarkSprites(): SpriteSource[] {
  return (Object.keys(SKATE_MARK_KEYS) as SkateMarkWay[]).map((way) => ({
    key: SKATE_MARK_KEYS[way],
    frames: SHADES.map((shade) => mark(SHAPES[way], shade)),
  }));
}
