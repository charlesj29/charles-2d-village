// What the window upstairs at the inn looks out on: the lake, in every light and weather.
import {
  createPixelCanvas,
  fillRect,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { fillShape, insideEllipse, stamp } from './paint';
import { rngFor } from './roomTones';

/**
 * What the window looks out on: by day, at sundown, at night, over ice, and in the rain (by day a grey sky
 * laid thinly over the lake, be it water or ice; at night a dark one, without the moon).
 */
export const LAKE_VIEWS = ['day', 'dusk', 'night', 'ice', 'rain', 'wet_night'] as const;
export type LakeView = (typeof LAKE_VIEWS)[number];
export const lakeViewKey = (view: LakeView): string => `lake_view_${view}`;
export const VIEW_BOAT_KEY = 'lake_view_boat';
/** The glass, inside the window's frame (px from its top-left). */
export const PANE = { x: 5, y: 4, width: 38, height: 19 } as const;
/** The far shore's line on the glass: the little boat sails below it. */
export const WATERLINE = 9;

const hex = (value: string): Rgba => hexToRgba(value);
const SKIES: Readonly<
  Record<
    LakeView,
    { sky: readonly Rgba[]; shore: Rgba; shoreLit: Rgba; water: readonly Rgba[]; glint: Rgba }
  >
> = {
  // prettier-ignore
  day: { sky: ['#8fd0ee', '#a6dcf2', '#c2e8f4', '#dcf2f2'].map(hex), shore: hex('#4f8f5a'), shoreLit: hex('#74b06a'), water: ['#7cc0d8', '#5ea8cc', '#4c94be'].map(hex), glint: hex('#e4f8fa') }, // prettier-ignore
  dusk: { sky: ['#8a78b4', '#c88aa8', '#f0a688', '#fbd092'].map(hex), shore: hex('#54506c'), shoreLit: hex('#76648a'), water: ['#f0b48c', '#c08aa4', '#8674a6'].map(hex), glint: hex('#ffe6b4') }, // prettier-ignore
  night: { sky: ['#161c3e', '#1c264e', '#26335f', '#314070'].map(hex), shore: hex('#141c34'), shoreLit: hex('#1e2a48'), water: ['#2c3e6c', '#22315a', '#1a264a'].map(hex), glint: hex('#a8bce8') }, // prettier-ignore
  ice: { sky: ['#b4d4e8', '#c6e0ee', '#daeaf2', '#ecf4f6'].map(hex), shore: hex('#7c98a4'), shoreLit: hex('#f2f8fa'), water: ['#e2f0f6', '#cfe4ee', '#bcd6e4'].map(hex), glint: hex('#ffffff') }, // prettier-ignore
  rain: { sky: ['#8494a4', '#93a2b0', '#a2b0ba', '#b2bec4'].map(hex), shore: hex('#4c6a66'), shoreLit: hex('#5e7e74'), water: ['#8fa6b4', '#7c96a8', '#6c889c'].map(hex), glint: hex('#c8d6de') }, // prettier-ignore
  wet_night: { sky: ['#1a2034', '#1f263c', '#252d44', '#2b344c'].map(hex), shore: hex('#121828'), shoreLit: hex('#1a2236'), water: ['#26324e', '#1f2a44', '#192238'].map(hex), glint: hex('#4a5a7c') }, // prettier-ignore
};

/** 48×28: the view alone, only where the glass is. */
export function paintView(kind: LakeView): PixelCanvas {
  const c = createPixelCanvas(48, 28);
  const { sky, shore, shoreLit, water, glint } = SKIES[kind];
  const { x: left, y: top, width, height } = PANE;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const above = y < WATERLINE;
      // (By day the rain only greys the water, or the ice, that is there.)
      if (kind === 'rain' && !above && (x + y) % 2) continue;
      const bands = above ? sky : water;
      const depth = above ? y / WATERLINE : (y - WATERLINE) / (height - WATERLINE);
      const at = depth * bands.length;
      // (Every second pixel a row early: the bands melt into each other.)
      const band = Math.min(bands.length - 1, Math.floor(at + ((x + y) % 2 ? 0.25 : 0)));
      setPixel(c, left + x, top + y, bands[band] ?? shore);
    }
  }
  // The far bank, with its trees.
  for (let x = 0; x < width; x++) {
    const tall = Math.round(1.6 + Math.sin(x / 3.1) * 0.9 + Math.sin(x / 1.3) * 0.7);
    for (let d = 0; d <= tall; d++) {
      setPixel(c, left + x, top + WATERLINE - d, d === tall ? shoreLit : shore);
    }
  }
  const rng = rngFor(`lake view ${kind}`);
  for (let i = 0; i < 12; i++) {
    const [x, y] = [rng.int(1, width - 5), rng.int(WATERLINE + 2, height - 2)];
    fillRect(c, left + x, top + y, rng.int(2, 4), 1, glint);
  }
  const spot = (x: number, y: number, tone: Rgba): void => setPixel(c, left + x, top + y, tone);
  if (kind === 'day' || kind === 'ice') {
    // prettier-ignore
    stamp(c, left + 22, top + 1, ['..www....', '.wwwwwww.', 'wwwwwwwww'], { w: hex('#ffffff') });
    // prettier-ignore
    stamp(c, left + 4, top + 2, ['..ww..', 'wwwwww'], { w: hex('#f4fbfc') });
  }
  if (kind === 'dusk') {
    // The sun, half way into the trees, and its road over the water.
    fillShape(
      c,
      (x, y) => insideEllipse(x, y, left + 27, top + 6, 3, 3) && y <= top + 7,
      hex('#fff0b8'),
    );
    for (let y = WATERLINE + 1; y < height; y += 2)
      fillRect(c, left + 25 - (y % 3), top + y, 5, 1, hex('#ffe6a4'));
  }
  if (kind === 'rain' || kind === 'wet_night') {
    // Slanting drops, here and there.
    for (let i = 0; i < 16; i++) {
      const [x, y] = [rng.int(1, width - 1), rng.int(0, height - 3)];
      spot(x, y, glint);
      spot(x - 1, y + 1, glint);
    }
  }
  if (kind === 'night') {
    // prettier-ignore
    stamp(c, left + 27, top + 1, ['.mm.', 'mm..', 'mm..', '.mm.'], { m: hex('#fdf6d4') });
    for (const [x, y] of [[3, 1], [8, 3], [13, 1], [18, 4], [22, 2], [35, 2], [33, 5], [6, 5]] as const) spot(x, y, hex('#dfe6ff')); // prettier-ignore
    for (let y = WATERLINE + 2; y < height; y += 2)
      fillRect(c, left + 27 - (y % 3), top + y, 3, 1, hex('#e6e8d8'));
  }
  return c;
}
