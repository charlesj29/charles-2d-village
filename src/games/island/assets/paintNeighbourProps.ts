// What the neighbours have in their hands: the carpenter's hammer (raised, and down on the nail), the
// grandmother's knitting with its ball of wool, and the basket of wild flowers.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { paintLetters } from './paintLetters';

export const NEIGHBOUR_KEYS = {
  hammer: 'chore_hammer',
  knitting: 'chore_knitting',
  posy: 'chore_posy',
} as const;

const C: Readonly<Record<string, Rgba>> = {
  o: hexToRgba('#4a2e1c'),
  h: hexToRgba('#b07a44'), // the handle
  m: hexToRgba('#aab0bc'), // iron
  M: hexToRgba('#747a8a'),
  w: hexToRgba('#fff2c0'), // a spark off the nail
  y: hexToRgba('#f0a0b0'), // wool
  Y: hexToRgba('#c87088'),
  n: hexToRgba('#e8dcc0'), // needles
  s: hexToRgba('#d8a452'), // wicker
  d: hexToRgba('#a4722e'),
  r: hexToRgba('#f0645c'),
  b: hexToRgba('#7aa2ec'),
  p: hexToRgba('#fff6e0'),
  l: hexToRgba('#ffd45c'),
  g: hexToRgba('#5c9a50'),
};

// prettier-ignore
const HAMMER_UP = ['.ooo....', 'ommMo...', 'ommMoo..', '.ooohho.', '...oohho', '.....ooo', '........', '........'];
// prettier-ignore
const HAMMER_DOWN = ['........', '........', '...ooooo', '.oohhhho', 'ommMoooo', 'ommMo...', 'ommMo...', 'w.oo.w..'];
// prettier-ignore
const KNITTING = ['n......n..', '.n....n...', '.oyyyyo...', 'oyYyYyyo..', 'oyyYyYyooo', '.oooooooyo', '.......ooo'];
const KNITTING_ON = ['..n..n....', '..n.n.....', ...KNITTING.slice(2)];
// prettier-ignore
const POSY = ['..r.b.l...', '.rgpglgb..', 'oogogogoo.', 'osdsdsdso.', '.odsdsdo..', '..ooooo...'];

const paint = (rows: readonly string[]) =>
  paintLetters(rows, rows[0]?.length ?? 0, (letter) => C[letter] ?? null);

export function paintNeighbourPropSprites(): SpriteSource[] {
  return [
    { key: NEIGHBOUR_KEYS.hammer, frames: [paint(HAMMER_UP), paint(HAMMER_DOWN)] },
    { key: NEIGHBOUR_KEYS.knitting, frames: [paint(KNITTING), paint(KNITTING_ON)] },
    { key: NEIGHBOUR_KEYS.posy, frames: [paint(POSY)] },
  ];
}
