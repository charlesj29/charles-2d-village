// The spring picnic (render/PicnicBlanket): a red gingham blanket with lunch set out in the middle
// of it, and the basket it all came in.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const PICNIC_KEYS = { blanket: 'picnic_blanket', basket: 'picnic_basket' } as const;

/** Just inside its three by three tiles. */
const WIDTH = 46;
const HEIGHT = 44;
/** The checks. */
const CHECK_PX = 4;

const CLOTH = {
  white: hexToRgba('#fff3e0'),
  pink: hexToRgba('#f3b0a0'),
  red: hexToRgba('#dd6a58'),
  hem: hexToRgba('#b84a3e'),
} as const;
const FOOD = {
  o: hexToRgba('#6a4630'), // outline
  w: hexToRgba('#ffffff'), // plates
  W: hexToRgba('#cfd6e2'), // ...shaded
  c: hexToRgba('#ffe2a8'), // sponge
  p: hexToRgba('#ff9cae'), // icing
  s: hexToRgba('#e0344a'), // strawberries
  g: hexToRgba('#6fae4a'), // lettuce
  b: hexToRgba('#e0b070'), // bread
} as const;

// prettier-ignore
const CAKE = [
  '....s..s....',
  '...pppppp...',
  '..oppppppo..',
  '..occcccco..',
  '..oppppppo..',
  '.woccccccow.',
  'wwwoooooowww',
  '.WWWWWWWWWW.',
];
// prettier-ignore
const SANDWICHES = [
  '..oo..oo..',
  '.obbo.bbo.',
  '.oggogggo.',
  'wobbobbbow',
  'wwooooooww',
  '.WWWWWWWW.',
];
/** Where each stands on the blanket (px from its top left): down the middle, between the villagers. */
const SET_OUT: readonly (readonly [rows: readonly string[], x: number, y: number])[] = [
  [CAKE, 17, 17],
  [SANDWICHES, 18, 26],
];

function blanket(): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const hem = x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1;
      const across = Math.floor((x - 1) / CHECK_PX) % 2 === 0;
      const along = Math.floor((y - 1) / CHECK_PX) % 2 === 0;
      const check = across && along ? CLOTH.red : across || along ? CLOTH.pink : CLOTH.white;
      setPixel(canvas, x, y, hem ? CLOTH.hem : check);
    }
  }
  for (const [rows, x, y] of SET_OUT) stamp(canvas, x, y, rows, FOOD);
  return canvas;
}

// prettier-ignore
const BASKET = [
  '....ooooo....',
  '...o.....o...',
  '..o.......o..',
  '.ooooooooooo.',
  'olLlLoHHHhhho',
  'oLlLlLohhhhho',
  '.ooooooooooo.',
  '.olLlLlLlLlo.',
  '.oLlLlLlLlLo.',
  '.olLlLlLlLlo.',
  '..ooooooooo..',
];
const WICKER = {
  o: hexToRgba('#5a3a1e'),
  l: hexToRgba('#d9a55a'),
  L: hexToRgba('#b98344'),
  h: hexToRgba('#dd6a58'), // a corner of cloth over the edge
  H: hexToRgba('#fff3e0'),
} as const;

export function paintPicnicSprites(): SpriteSource[] {
  const basket = createPixelCanvas(BASKET[0]?.length ?? 0, BASKET.length);
  stamp(basket, 0, 0, BASKET, WICKER);
  return [
    { key: PICNIC_KEYS.blanket, frames: [blanket()] },
    { key: PICNIC_KEYS.basket, frames: [basket] },
  ];
}
