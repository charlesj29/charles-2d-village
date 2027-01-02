// The things you carry for the villagers (content/favours.ts): small pictures, held before your chest and
// shown on the note under the clock. Each has a soft outline in a darker shade of its own colour.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { FAVOUR_ITEMS, type FavourItem } from '../core/content/favours';

export const favourItemKey = (item: FavourItem): string => `favour_${item}`;

interface Picture {
  readonly rows: readonly string[];
  /** Its own inks; the shared ones are in `INKS`. */
  readonly inks: Readonly<Record<string, string>>;
}

/** White shine, and the green of stalks and leaves with its shade. */
const INKS: Readonly<Record<string, string>> = { w: '#ffffff', g: '#7cb04a', G: '#4c7a34' };

/** `o` is always the outline. */
// prettier-ignore
const PICTURES: Readonly<Record<FavourItem, Picture>> = {
  parcel: {
    rows: [
      '..rr.rr..',
      '...rRr...',
      'ooooRoooo',
      'ollbrbbbo',
      'olbbrbbBo',
      'orrrRrrro',
      'obbbrbbBo',
      'oBBBRBBBo',
      'ooooooooo',
    ],
    inks: { o: '#7a4e28', b: '#d8a868', l: '#ecc890', B: '#b88448', r: '#e05a52', R: '#a83a38' },
  },
  loaf: {
    rows: [
      '..ooooo..',
      '.obtbtbo.',
      'obbtbtbbo',
      'olbbbbbBo',
      'obbbbbBBo',
      '.oBBBBBo.',
      '..ooooo..',
    ],
    inks: { o: '#7c4420', b: '#dc9a4c', l: '#f0bc70', B: '#b87434', t: '#f8e0a8' },
  },
  eggs: {
    rows: [
      '..hhhhh..',
      '.h.....h.',
      '.hee.eeh.',
      'heleeleeh',
      'heeEeeEeh',
      'ohhhhhhho',
      '.obhbhbo.',
      '..ooooo..',
    ],
    inks: { o: '#6e4420', h: '#a8703a', b: '#d09a58', e: '#f6e4cc', l: '#fffaf0', E: '#e0b890' },
  },
  wood: {
    rows: [
      '.ooooooo.',
      'occobbbBo',
      'oclobbBBo',
      'ooooooooo',
      'rccorbbBr',
      'rclorbBBr',
      '.ooooooo.',
    ],
    inks: { o: '#5c3820', b: '#a06a3c', B: '#7e5030', c: '#e8c088', l: '#c8945c', r: '#e6d3a8' },
  },
  scarf: {
    rows: [
      '.ooooooo.',
      'oaaccaaco',
      'oaaccaaco',
      'oAAccAAco',
      '.ooooaaco',
      '....oaaco',
      '....occco',
      '....oaoao',
    ],
    inks: { o: '#3a4a7c', a: '#6c90d4', A: '#5474b4', c: '#f4ecd8' },
  },
  flowers: {
    rows: [
      '..pp..yy.',
      '.ppwpyyoy',
      '..pp.gyy.',
      '.bbg.gmm.',
      'bbwbgmmwm',
      '.bbGgGmm.',
      '..sssss..',
      '...GgG...',
      '..G.g.G..',
    ],
    inks: { o: '#e08a2c', p: '#f08cae', y: '#ffd24e', b: '#8cb4f0', m: '#c894e0', s: '#f4ecd8' },
  },
  can: {
    rows: [
      '...oooo..',
      '..o....o.',
      'o.ooooooo',
      'oooltttTo',
      '.otlttTo.',
      '..otttTo.',
      '..otTTTo.',
      '..oooooo.',
    ],
    inks: { o: '#2c5a5e', t: '#5caeaa', l: '#a4dcd4', T: '#3e888a' },
  },
  rollingPin: {
    rows: [
      '......oo.',
      '.....ohHo',
      '....oooo.',
      '...olbo..',
      '..olbBo..',
      '.olbBo...',
      '.oooo....',
      'ohHo.....',
      '.oo......',
    ],
    inks: { o: '#6e3420', b: '#cc8452', l: '#eaae7c', B: '#a8603a', h: '#e8c088', H: '#b88a54' },
  },
  tea: {
    rows: [
      '..ooooo..',
      '.olaaaAo.',
      '.ooooooo.',
      '.oalccAo.',
      '.oacgcAo.',
      '.oagggAo.',
      '.oaccCAo.',
      '.ooooooo.',
    ],
    inks: { o: '#5c2c34', a: '#cc5a58', l: '#ec9088', A: '#a03e44', c: '#fbf0d4', C: '#e0cca0' },
  },
  book: {
    rows: [
      'ooooooo..',
      'oblbbbbo.',
      'obbbybbo.',
      'obbyyybo.',
      'obbbybbo.',
      'obBBBBBo.',
      'occccccco',
      'oooooooo.',
    ],
    inks: { o: '#2c2f5c', b: '#565ca8', l: '#8088d0', B: '#444a8c', y: '#ffd86a', c: '#f4ecd8' },
  },
  jam: {
    rows: [
      '..ooooo..',
      '.occrcro.',
      '.orcrcco.',
      '..ooooo..',
      '.ojlljjo.',
      '.ojwwwJo.',
      '.ojwwwJo.',
      '.ojjjJJo.',
      '..ooooo..',
    ],
    inks: { o: '#4a2044', c: '#fbf0d4', r: '#e0706c', j: '#8a3a78', l: '#b868a4', J: '#662a5c' },
  },
  fish: {
    rows: [
      '...oooo..o.',
      '..ossssooso',
      '.oskssSssSo',
      'ossssssSsSo',
      '.obbbbSoosO',
      '..oooo...o.',
    ],
    inks: { o: '#3c5a78', O: '#3c5a78', s: '#88b4d4', S: '#6490b4', b: '#eaf2f0', k: '#22303c' },
  },
  apple: {
    rows: [
      '....og..',
      '...oGgg.',
      '.oorroo.',
      'orlrrrro',
      'orlrrrRo',
      'orrrrrRo',
      '.orrRRo.',
      '..oooo..',
    ],
    inks: { o: '#7c2428', r: '#e05048', l: '#ffa898', R: '#b03438' },
  },
  bun: {
    rows: [
      '..oooo..',
      '.olbbbo.',
      'olbbbbbo',
      'obbbbbBo',
      'pppppppp',
      'pcpcpcpP',
      '.PPPPPP.',
    ],
    inks: { o: '#7c4420', b: '#e8a854', l: '#fad490', p: '#f6ecd8', c: '#e0908c', P: '#c8b490' },
  },
  shell: {
    rows: [
      '..ooooo..',
      '.opwpwpo.',
      'opwpwpwPo',
      'opwpwpwPo',
      '.opwpwPo.',
      '..opwPo..',
      '.opPPPPo.',
      '..ooooo..',
    ],
    inks: { o: '#a04c5c', p: '#f6a8ac', w: '#fff0ea', P: '#d87c88' },
  },
};

function paint({ rows, inks }: Picture): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  const colors = new Map<string, Rgba>(
    Object.entries({ ...INKS, ...inks }).map(([letter, hex]) => [letter, hexToRgba(hex)]),
  );
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const color = colors.get(letter);
      if (color) setPixel(canvas, x, y, color);
    });
  });
  return canvas;
}

export const paintFavourItem = (item: FavourItem): PixelCanvas => paint(PICTURES[item]);

export function paintFavourItemSprites(): SpriteSource[] {
  return FAVOUR_ITEMS.map((item) => ({
    key: favourItemKey(item),
    frames: [paintFavourItem(item)],
  }));
}
