// The little hearts that float up over an animal you stroke or feed, and the crumbs for the ducks.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const HEART_KEY = 'love_heart';
export const CRUMB_KEY = 'duck_crumb';
/** The heart's frames: just popping up, whole, and nearly gone. */
export const HEART_FRAMES = { small: 0, whole: 1, tiny: 2 } as const;

const COLOURS: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#9c2c48'),
  r: hexToRgba('#f0607c'),
  R: hexToRgba('#d2425f'),
  l: hexToRgba('#ffc2cc'),
  b: hexToRgba('#f4dcae'),
  B: hexToRgba('#c99654'),
};

// prettier-ignore
const HEARTS: readonly (readonly string[])[] = [
  ['.........', '..oo.oo..', '.olrorRo.', '.orrrrRo.', '..orrRo..', '...oRo...', '....o....', '.........'],
  ['.ooo.ooo.', 'ollrorrRo', 'olrrrrrRo', 'orrrrrrRo', '.orrrrRo.', '..orrRo..', '...oRo...', '....o....'],
  ['.........', '.........', '...o.o...', '..orrRo..', '...oRo...', '....o....', '.........', '.........'],
];
// prettier-ignore
const CRUMB = ['bb', 'bB'];

function picture(rows: readonly string[]): PixelCanvas {
  const c = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(c, 0, 0, rows, COLOURS);
  return c;
}

export function paintPettingSprites(): SpriteSource[] {
  return [
    { key: HEART_KEY, frames: HEARTS.map(picture) },
    { key: CRUMB_KEY, frames: [picture(CRUMB)] },
  ];
}
