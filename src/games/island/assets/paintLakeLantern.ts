// The paper lanterns set on the lake on summer's last evening: a little paper box lit from inside,
// its corner posts on a wooden float, in a few colours of paper, the candle flickering (two frames
// each); and its light on the water under it, broken up by ripples (two frames), in a soft
// warm glow. They shine by themselves.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const LAKE_LANTERN_KEYS = {
  lantern: 'lake_lantern',
  shine: 'lake_lantern_shine',
  glow: 'glow_lake_lantern',
} as const;
/** The candle's frames for each colour of paper (the sheet has them one colour after another). */
export const LAKE_LANTERN_FLICKER = 2;
export const LAKE_LANTERN_SHINE_FRAMES = 2;

const WOOD = { k: hexToRgba('#6a3a22'), b: hexToRgba('#8a5a34'), d: hexToRgba('#4a2c1c') } as const;

/** P the paper, L nearer the flame, H the flame's own light through it. */
const PAPERS = [
  { P: hexToRgba('#f08a3c'), L: hexToRgba('#ffbe5c'), H: hexToRgba('#fff2b4') }, // amber
  { P: hexToRgba('#e0605a'), L: hexToRgba('#ff9a7c'), H: hexToRgba('#ffe2b8') }, // coral
  { P: hexToRgba('#f0c878'), L: hexToRgba('#ffe6a4'), H: hexToRgba('#fffbe0') }, // cream
] as const;

// prettier-ignore
const BODY = [
  [
    '.kPPPPPk.',
    '.kPLLLPk.',
    '.kLLHLLk.',
    '.kLHHHLk.',
    '.kLLHLLk.',
    '.kPLLLPk.',
    'bbbbbbbbb',
    '.ddddddd.',
  ],
  [
    '.kPPPPPk.',
    '.kPPLPPk.',
    '.kPLHLPk.',
    '.kLHHLLk.',
    '.kLLHLLk.',
    '.kPLLLPk.',
    'bbbbbbbbb',
    '.ddddddd.',
  ],
] as const;

const SHINE_COLOURS = { o: hexToRgba('#f09a4c'), y: hexToRgba('#ffd27c') } as const;
// prettier-ignore
const SHINE = [
  ['.oyyyyyo.', '..oyyyo..', '.........', '..oyyo...', '.........', '....oo...'],
  ['..oyyyo..', '.oyyyyo..', '.........', '...oyyo..', '.........', '...oo....'],
] as const;

function fromRows(
  rows: readonly string[],
  colours: Readonly<Record<string, ReturnType<typeof hexToRgba>>>,
): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(canvas, 0, 0, rows, colours);
  return canvas;
}

const GLOW = { width: 44, height: 26 } as const;
/**
 * From the rim inwards: redder and fainter further out, so over the dark blue water it stays warm
 * (a pale light blended over blue would go grey).
 */
const GLOW_RINGS = [
  ['#ff6a2a', 10],
  ['#ff6e2c', 20],
  ['#ff7630', 32],
  ['#ff8036', 46],
  ['#ff8e40', 62],
  ['#ffa04e', 80],
  ['#ffb662', 100],
] as const;

function glow(): PixelCanvas {
  const { width, height } = GLOW;
  const canvas = createPixelCanvas(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x + 0.5 - width / 2) / (width / 2);
      const dy = (y + 0.5 - height / 2) / (height / 2);
      const ring = GLOW_RINGS[Math.floor((1 - Math.hypot(dx, dy)) * GLOW_RINGS.length)];
      if (ring) setPixel(canvas, x, y, hexToRgba(ring[0], ring[1]));
    }
  }
  return canvas;
}

export function paintLakeLanternSprites(): SpriteSource[] {
  return [
    {
      key: LAKE_LANTERN_KEYS.lantern,
      frames: PAPERS.flatMap((paper) => BODY.map((rows) => fromRows(rows, { ...WOOD, ...paper }))),
    },
    { key: LAKE_LANTERN_KEYS.glow, frames: [glow()] },
    { key: LAKE_LANTERN_KEYS.shine, frames: SHINE.map((rows) => fromRows(rows, SHINE_COLOURS)) },
  ];
}
