// What the bakery bakes, as little stamps: for its shelves, its counter and the baker's tray. Each has
// a soft rim the colour of its own crust or cream, lit from the top-left.
import { hexToRgba } from '@/shared/render/pixelCanvas';

export const BREAD_COLOURS = {
  o: hexToRgba('#7a431d'), // a crust's rim
  d: hexToRgba('#a9632b'), // crust, shaded
  b: hexToRgba('#cf8d42'), // crust
  l: hexToRgba('#ecb868'), // crust, lit
  h: hexToRgba('#fde6b0'), // a floury top
  r: hexToRgba('#c23a40'), // cherries, jam
  R: hexToRgba('#f08a7c'),
  w: hexToRgba('#fff6e6'), // cream
  W: hexToRgba('#e8d3b6'),
  e: hexToRgba('#a98a70'), // cream's rim
  p: hexToRgba('#6b4028'), // chocolate
  P: hexToRgba('#96603c'),
  k: hexToRgba('#46261a'), // chocolate's rim
  g: hexToRgba('#6fa04e'), // a leaf
} as const;

// prettier-ignore
export const BREADS = {
  /** A big round loaf, scored across. */
  round: [
    '..ooooo..',
    '.ollhllo.',
    'olbhlbhbo',
    'obhbbhbdo',
    'obbbbbddo',
    '.ooooooo.',
  ],
  /** A tin loaf. */
  tin: [
    '.oooooo.',
    'ollllllo',
    'olhhhhbo',
    'obddddbo',
    'obbbbbdo',
    '.oooooo.',
  ],
  bun: [
    '.ooo.',
    'ohlbo',
    'olbdo',
    '.ooo.',
  ],
  croissant: [
    '..oooo..',
    '.ohdlbo.',
    'olhdldbo',
    'obo..odo',
    '.o....o.',
  ],
  /** A pie with a lattice top. */
  pie: [
    '..oooooo..',
    '.olRlrlro.',
    'olRlrlrlbo',
    'ohllllbbdo',
    '.obWbWbdo.',
    '..oooooo..',
  ],
  /** A cream cake with cherries. */
  cake: [
    '...rr..rr..',
    '..eRreeRre.',
    '.ewwwwwwwWe',
    '.ewwwwwwWWe',
    '.errRrrrrre',
    '.ewwwwwwWWe',
    '.kPpppppppk',
    '..kkkkkkkk.',
  ],
  tart: [
    '.oooo.',
    'orRgro',
    'ohlbdo',
    '.oooo.',
  ],
  /** Baguettes standing on end (for the basket). */
  baguette: [
    '.oo.',
    'ohlo',
    'olbo',
    'odho',
    'ohlo',
    'olbo',
    'odho',
    'ohlo',
    'olbo',
    'odho',
    'olbo',
    'obdo',
  ],
} as const;

export type Bread = keyof typeof BREADS;
