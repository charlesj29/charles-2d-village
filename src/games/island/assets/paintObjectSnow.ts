// Snow on the village's things in winter: a cap of snow along every top surface of fences, gates,
// benches, the well, the market stall, lamp posts, rocks, stumps, the haystack, the mailbox, the
// pasture gate, the stargazing lookout, the rocks round the hot spring and the like. A top surface is any pixel with open sky right above it (a rail's top, a seat, the
// round of a rock); the snow lies there and a pixel or two below, white over a pale blue shade.
// A floor open to the sky (the lookout's deck) snows over all along its boards, the seams between
// them still showing as soft blue lines.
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
import { PALETTE, type Ramp } from './palette';
import { HEDGE_TOP, HEDGE_TOP_ROWS } from './paintHedge';
import { LOOKOUT_FLOOR_ROWS } from './paintStargazing';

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
  // (Not the rocking chair: that is indoors.)
  [/^(rock(?!ing)|stump|haystack|beehive)/, DEEP],
  [
    /^(fence|bench|log_bench|log_stool|well$|lamp_post$|mailbox|sign$|wood_pile|barrel$|crate$|stone_lantern$|path_lantern$|chopping_block$|flower_pot$|feed_trough$|pasture_trough$|market_stall|notice_board$|pasture_gate$|pasture_swung_gate$|lookout_(left|up|right)$|hot_spring$|hedge_|bicycle$|flower_barrow$|bird_bath$|parcel_cart$|watering_can$|milk_churns$)/,
    SHALLOW,
  ],
];

const SNOW = [hexToRgba('#ffffff'), hexToRgba('#e6eef8'), hexToRgba('#cfdbea')] as const;

/** Floors open to the sky, and the hedges' clipped tops: the boards' (or leaves') colours, and the rows the floor spans (top to bottom). */
const OPEN_FLOORS: readonly (readonly [
  match: RegExp,
  boards: Ramp,
  rows: { readonly from: number; readonly to: number },
])[] = [
  [/^lookout_(left|up|right)$/, PALETTE.dock, LOOKOUT_FLOOR_ROWS],
  [/^hedge_/, HEDGE_TOP, HEDGE_TOP_ROWS],
];

const sameColour = (a: readonly number[], b: readonly number[]): boolean =>
  a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/**
 * Snow over a floor's boards (in place on `out`): the boards white, their dark seams (and the nail
 * heads in them) a soft blue.
 */
export function floorSnow(
  canvas: PixelCanvas,
  out: PixelCanvas,
  boards: Ramp,
  rows: { readonly from: number; readonly to: number },
): void {
  const board = (x: number, y: number): boolean => {
    const c = getPixel(canvas, x, y);
    return [boards.dark, boards.base, boards.light, boards.highlight].some((b) => sameColour(c, b));
  };
  for (let y = rows.from; y < rows.to; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const colour = getPixel(canvas, x, y);
      if (colour[3] === 0) continue;
      // A nail head in the boards (a lone dark pixel) goes under the snow too.
      const nail =
        !board(x, y) && board(x - 1, y) && board(x + 1, y) && board(x, y - 1) && board(x, y + 1);
      if (nail || sameColour(colour, boards.dark)) setPixel(out, x, y, SNOW[2]);
      else if ([boards.base, boards.light, boards.highlight].some((c) => sameColour(colour, c))) {
        setPixel(out, x, y, (x + y) % 7 === 0 ? SNOW[1] : SNOW[0]);
      }
    }
  }
}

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
    const floor = OPEN_FLOORS.find(([match]) => match.test(source.key));
    const frames = source.frames.map((f) => {
      const out = snowCap(f, depth, reach);
      if (floor) floorSnow(f, out, floor[1], floor[2]);
      return out;
    });
    return [{ key: roofSnowKey(source.key), frames }];
  });
}
