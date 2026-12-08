// Snow on the village's things in winter: a cap of snow along every top surface of fences, gates,
// benches, the well, the market stall, lamp posts, rocks, stumps, the haystack, the mailbox and
// the like. A top surface is any pixel with open sky right above it (a rail's top, a seat, the
// round of a rock); the snow lies there and a pixel or two below, white over a pale blue shade.
// Drawn and faded in like the snow on the roofs (`<key>_snow`, see `paintRoofSnow.ts`).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { roofSnowKey } from './paintRoofSnow';

/** How deep the snow lies on each kind of thing (pixels); rounded, heavy things hold more. */
const DEEP = 3;
const SHALLOW = 2;
/**
 * Things with a roof over part of them: snow only on their top part (as a share of the sprite's
 * height), not on what stands under the roof (the stall's crates, the well's bucket).
 */
const UNDER_ROOF: readonly (readonly [match: RegExp, topShare: number])[] = [
  [/^market_stall$/, 0.36],
  [/^well$/, 0.25],
];
const SNOW_DEPTHS: readonly (readonly [match: RegExp, depth: number])[] = [
  [/^(rock|stump|haystack)/, DEEP],
  [
    /^(fence|bench|log_bench|log_stool|well$|lamp_post$|mailbox|sign$|wood_pile|barrel$|crate$|stone_lantern$|chopping_block$|flower_pot$|feed_trough$|pasture_trough$|market_stall|notice_board$)/,
    SHALLOW,
  ],
];

const SNOW = [hexToRgba('#ffffff'), hexToRgba('#e6eef8'), hexToRgba('#cfdbea')] as const;

/** How deep the snow lies on a sprite, or null if it gets none. */
export function snowDepthOf(key: string): number | null {
  return SNOW_DEPTHS.find(([match]) => match.test(key))?.[1] ?? null;
}

/** How far down the sprite snow can lie (share of its height): all the way, unless under a roof. */
export function snowReachOf(key: string): number {
  return UNDER_ROOF.find(([match]) => match.test(key))?.[1] ?? 1;
}

/** The overlay: snow along every top surface of the sprite (down to `reach` of its height). */
export function snowCap(canvas: PixelCanvas, depth: number, reach = 1): PixelCanvas {
  const lowest = canvas.height * reach;
  const out = createPixelCanvas(canvas.width, canvas.height);
  const opaque = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < canvas.width && y < canvas.height && getPixel(canvas, x, y)[3] > 0;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (y >= lowest || !opaque(x, y) || opaque(x, y - 1)) continue;
      // Open sky above: the snow settles here, and as deep as the thing is below.
      for (let d = 0; d < depth && opaque(x, y + d); d++) {
        setPixel(out, x, y + d, SNOW[Math.min(d, SNOW.length - 1)] ?? SNOW[0]);
      }
    }
  }
  return out;
}

/** A `<key>_snow` overlay for each thing that holds snow (every frame, the same size). */
export function paintObjectSnow(sources: readonly SpriteSource[]): SpriteSource[] {
  return sources.flatMap((source) => {
    const depth = snowDepthOf(source.key);
    if (depth === null || source.frames.length === 0) return [];
    const reach = snowReachOf(source.key);
    return [
      { key: roofSnowKey(source.key), frames: source.frames.map((f) => snowCap(f, depth, reach)) },
    ];
  });
}
