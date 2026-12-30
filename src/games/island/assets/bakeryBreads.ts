// What the bakery bakes, as little stamps with their own dark outline: for its shelves, its counter
// and the baker's tray.
import { hexToRgba } from '@/shared/render/pixelCanvas';

export const BREAD_COLOURS = {
  o: hexToRgba('#5e3418'), // outline
  d: hexToRgba('#a5622a'), // crust, shaded
  b: hexToRgba('#cb8a42'), // crust
  l: hexToRgba('#e8b264'), // crust, lit
  h: hexToRgba('#fae0a4'), // a floury top
  r: hexToRgba('#c23a40'), // cherries, jam
  R: hexToRgba('#ee7a70'),
  w: hexToRgba('#fff4e0'), // cream
  W: hexToRgba('#e4d0b4'),
  p: hexToRgba('#6b4028'), // chocolate
  P: hexToRgba('#8f5a38'),
  g: hexToRgba('#6fa04e'), // a leaf
} as const;

// prettier-ignore
export const BREADS = {
  /** A big round loaf, scored across. */
  round: [
    '..ooooo..',
    '.ollhllo.',
    'olhblhblo',
    'obblbblbo',
    'odbbbbbdo',
    '.ooooooo.',
  ],
  /** A tin loaf. */
  tin: [
    '.oooooo.',
    'olhllhlo',
    'oblbblbo',
    'odbbbbdo',
    'oddddddo',
    '.oooooo.',
  ],
  bun: [
    '.ooo.',
    'olhlo',
    'obbbo',
    '.ooo.',
  ],
  croissant: [
    '..oooo..',
    '.olblbo.',
    'olbdbdlo',
    'obo..obo',
    '.o....o.',
  ],
  /** A pie with a lattice top. */
  pie: [
    '..oooooo..',
    '.olrlRlro.',
    'olRlrlrRlo',
    'ollllllllo',
    '.odbbbbdo.',
    '..oooooo..',
  ],
  /** A cream cake with cherries. */
  cake: [
    '...oo..oo..',
    '..orRoorRo.',
    '.owwwwwwwwo',
    '.owWwWwwWWo',
    '.orrrrrrrro',
    '.owwwwwwWWo',
    '.oppppppppo',
    '..oooooooo.',
  ],
  tart: [
    '.oooo.',
    'orRgro',
    'olllbo',
    '.oooo.',
  ],
  /** Baguettes standing on end (for the basket). */
  baguette: [
    '.oo.',
    'olho',
    'olbo',
    'ohbo',
    'olbo',
    'olho',
    'olbo',
    'obbo',
    'ohbo',
    'olbo',
    'obdo',
    'obdo',
  ],
} as const;

export type Bread = keyof typeof BREADS;
