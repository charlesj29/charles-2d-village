// The beach's finds to pick up (see `core/systems/shoreFinds.ts`): a shell, a starfish, a piece of
// sea glass, each a little bigger and brighter than the shells painted into the sand (those are
// only scenery), with a grain of wet sand under it. And the glint that catches your eye. The
// journal's Shore page shows the same pictures, larger.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { SHORE_FIND_IDS, type ShoreFindId } from '../core/content/shore';
import { stamp } from './paint';

export const shoreFindKey = (id: ShoreFindId): string => `shore_find_${id}`;
export const SHORE_GLINT_KEY = 'shore_glint';
/** The glint grows and fades: a speck, a cross, a star. */
export const SHORE_GLINT_FRAMES = 3;

/** Every find's picture is this size, the find centred and resting on its bottom row. */
const FIND_PX = 11;
const GLINT_PX = 5;

const c = hexToRgba;
const WET = c('#c8b27a');

interface FindArt {
  readonly rows: readonly string[];
  readonly colours: Readonly<Record<string, ReturnType<typeof hexToRgba>>>;
}

// prettier-ignore
const FINDS: Readonly<Record<ShoreFindId, FindArt>> = {
  cockle: {
    rows: [
      '..ooooo..',
      '.owlwlwo.',
      'owlwlwlwo',
      'owlwlwlwo',
      '.owlwlwo.',
      '..obbbo..',
      '...ooo...',
    ],
    colours: { o: c('#9c7458'), w: c('#fff4e4'), l: c('#e2c6a2'), b: c('#c8a07c') },
  },
  scallop: {
    rows: [
      '..ooooo..',
      '.opwpwpo.',
      'opwpwpwpo',
      'opwpwpwpo',
      '.opwpwpo.',
      '..opwpo..',
      '.ooopooo.',
      '.ooooooo.',
    ],
    colours: { o: c('#b0606a'), w: c('#fde4e4'), p: c('#f29aa6') },
  },
  whelk: {
    rows: [
      '.....oo.',
      '....olwo',
      '...olwbo',
      '..olwbbo',
      '.olwbwbo',
      'olwbwbo.',
      'owbbbo..',
      '.oooo...',
    ],
    colours: { o: c('#6e4a2e'), w: c('#f6e6cc'), l: c('#fffaf0'), b: c('#c49468') },
  },
  starfish: {
    rows: [
      '....o....',
      '...oro...',
      '...oro...',
      'ooorlrooo',
      'orrrlrrro',
      '.oorlroo.',
      '..orlro..',
      '.oro.oro.',
      '.oo...oo.',
    ],
    colours: { o: c('#a8343c'), r: c('#ec6a64'), l: c('#ffc0a8') },
  },
  greenGlass: {
    rows: [
      '..ooo..',
      '.oghgo.',
      'ogghggo',
      'ogggggo',
      '.ogggo.',
      '..ooo..',
    ],
    colours: { o: c('#2c7a5a'), g: c('#74cc9e'), h: c('#e2fff0') },
  },
  sandDollar: {
    rows: [
      '..oooo..',
      '.owwwwo.',
      'owdwwdwo',
      'owwddwwo',
      'owwddwwo',
      'owdwwdwo',
      '.owwwwo.',
      '..oooo..',
    ],
    colours: { o: c('#a8987c'), w: c('#fbf5e6'), d: c('#c6b89e') },
  },
  blueGlass: {
    rows: [
      '.oooo..',
      'obhbbo.',
      'obbhbbo',
      'obbbbbo',
      '.obbbo.',
      '..ooo..',
    ],
    colours: { o: c('#2a5698'), b: c('#7ab4ee'), h: c('#e8f6ff') },
  },
  cowrie: {
    rows: [
      '...oooo...',
      '.oochhcoo.',
      'ocscccscso',
      'occscsccco',
      '.oscccsco.',
      '...oooo...',
    ],
    colours: { o: c('#6a3c1c'), c: c('#f0cc96'), s: c('#9a5a2c'), h: c('#fffaf0') },
  },
};

function paintFind({ rows, colours }: FindArt): PixelCanvas {
  const canvas = createPixelCanvas(FIND_PX, FIND_PX);
  const width = Math.max(...rows.map((row) => row.length));
  const left = Math.floor((FIND_PX - width) / 2);
  const top = FIND_PX - 1 - rows.length;
  // A grain of wet sand under it, a row lower, where it was pressed in.
  stamp(canvas, left + 1, FIND_PX - 1, ['w'.repeat(Math.max(1, width - 2))], { w: WET });
  stamp(canvas, left, top, rows, colours);
  return canvas;
}

// prettier-ignore
const GLINT: readonly (readonly string[])[] = [
  ['.....', '.....', '..w..', '.....', '.....'],
  ['.....', '..y..', '.ywy.', '..y..', '.....'],
  ['..y..', '..w..', 'ywwwy', '..w..', '..y..'],
];

export function paintShoreFindSprites(): SpriteSource[] {
  const glint = GLINT.map((rows) => {
    const canvas = createPixelCanvas(GLINT_PX, GLINT_PX);
    stamp(canvas, 0, 0, rows, { w: c('#ffffff'), y: c('#fff2a8') });
    return canvas;
  });
  return [
    ...SHORE_FIND_IDS.map((id) => ({ key: shoreFindKey(id), frames: [paintFind(FINDS[id])] })),
    { key: SHORE_GLINT_KEY, frames: glint },
  ];
}
