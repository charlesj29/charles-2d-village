// The kid's kite: a diamond of red and yellow on a cross of sticks, its tail of bows waving (three
// frames), and one pixel of string, repeated along the line from the kid's hand
// (render/KiteFlying). The string is tied where the sticks cross.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const KITE_KEYS = { kite: 'kite', string: 'kite_string' } as const;
export const KITE_FRAME_COUNT = 3;
/** Where the string is tied (the sticks' crossing), from the sprite's top-left. */
export const KITE_BRIDLE = { x: 4, y: 4 } as const;

const COLOURS = {
  o: hexToRgba('#5a2a2a'), // outline
  s: hexToRgba('#8a5a30'), // sticks
  R: hexToRgba('#e04a3a'),
  Y: hexToRgba('#f6c84a'),
  t: hexToRgba('#4a3a3a'), // the tail's cord
  b: hexToRgba('#4aa0e0'), // bows
  p: hexToRgba('#f08ab0'),
} as const;
const STRING = hexToRgba('#f4f0e6');

// prettier-ignore
const DIAMOND = [
  '....o....',
  '...oso...',
  '..oRsYo..',
  '.oRRsYYo.',
  'ossssssso',
  '.oYYsRRo.',
  '..oYsRo..',
  '...oso...',
  '....o....',
];
const TAIL_ROWS = 8;
/** Bows tied along the tail, every few pixels, alternating colours. */
const BOWS = [
  { row: 2, colour: COLOURS.b },
  { row: 5, colour: COLOURS.p },
  { row: 8, colour: COLOURS.b },
] as const;
const WIDTH = DIAMOND[0]?.length ?? 0;

/** The tail sways as a wave running down it; each frame moves the wave on a third. */
function kiteFrame(frame: number): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, DIAMOND.length + TAIL_ROWS);
  stamp(canvas, 0, 0, DIAMOND, COLOURS);
  const tailX = (row: number): number =>
    KITE_BRIDLE.x + Math.round(Math.sin(((row + frame * 2) / 6) * Math.PI * 2) * 1.4);
  for (let row = 1; row <= TAIL_ROWS; row++) {
    setPixel(canvas, tailX(row), DIAMOND.length - 1 + row, COLOURS.t);
  }
  for (const { row, colour } of BOWS) {
    const x = tailX(Math.min(row, TAIL_ROWS));
    const y = DIAMOND.length - 1 + Math.min(row, TAIL_ROWS);
    if (x - 1 >= 0) setPixel(canvas, x - 1, y, colour);
    if (x + 1 < WIDTH) setPixel(canvas, x + 1, y, colour);
  }
  return canvas;
}

function stringPixel(): PixelCanvas {
  const canvas = createPixelCanvas(1, 1);
  setPixel(canvas, 0, 0, STRING);
  return canvas;
}

export function paintKiteSprites(): SpriteSource[] {
  return [
    {
      key: KITE_KEYS.kite,
      frames: Array.from({ length: KITE_FRAME_COUNT }, (_, i) => kiteFrame(i)),
    },
    { key: KITE_KEYS.string, frames: [stringPixel()] },
  ];
}
