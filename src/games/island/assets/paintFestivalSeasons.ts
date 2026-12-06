// The festival's seasonal touches, set out at the foot of the festival poles: baskets of flowers
// for the spring blossom fair, carved pumpkins for the autumn harvest (their faces glow at night),
// and for the winter lantern night a little fir tree on the plaza hung with baubles and lights
// that twinkle (the glow and the lights are drawn again on their own, lit by themselves).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';

export const FESTIVAL_SEASON_KEYS = {
  basket: 'festival_basket',
  pumpkin: 'festival_pumpkin',
  pumpkinGlow: 'festival_pumpkin_glow',
  tree: 'festival_tree',
  /** Two frames: the lights twinkle between them. */
  treeLights: 'festival_tree_lights',
} as const;

const C: Readonly<Record<string, string>> = {
  o: '#3a2416',
  // basket and flowers
  b: '#b8864a',
  B: '#8a5e30',
  p: '#f6a8c4',
  P: '#d8789c',
  w: '#fff4f8',
  y: '#ffd84a',
  g: '#62b844',
  G: '#3f9142',
  // pumpkin
  n: '#f08a2c',
  N: '#c0601a',
  h: '#ffb860',
  s: '#5a7a2a',
  f: '#ffe07a',
  F: '#ffb040',
  // fir tree
  t: '#2c7848',
  T: '#1f5a38',
  l: '#40965a',
  k: '#6a4630',
  r: '#e83a3a',
  u: '#5aa0e0',
  a: '#ffd040',
  W: '#fffbe0',
};

function fromRows(rows: readonly string[], keep?: (letter: string) => boolean): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex = C[letter];
      if (hex && (!keep || keep(letter))) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}

// prettier-ignore
const BASKET = [
  '..p.w.y..',
  '.pPgwgyp.',
  '.gwpGpPw.',
  'ooooooooo',
  'obBbBbBbo',
  'obbbbbbbo',
  '.oBbBbBo.',
  '..ooooo..',
];
// prettier-ignore
const PUMPKIN = [
  '....s....',
  '...os....',
  '.oonnnoo.',
  'onhfnnfNo',
  'onnnnnnNo',
  'onFfFfFNo',
  'onnFfFnNo',
  '.oNNNNNo.',
];
// prettier-ignore
const TREE = [
  '......W......',
  '.....ala.....',
  '.....tlt.....',
  '....tlrlt....',
  '...ttltttT...',
  '....tatuT....',
  '...tltttltT..',
  '..tlltrttTT..',
  '...ttatlttT..',
  '..tltttutltT.',
  '.tlltrttltTT.',
  '..ttttatttTT.',
  '.tltutttrltTT',
  'tllttltttltTT',
  '.TTTTTTTTTTT.',
  '.....kkk.....',
  '.....kkk.....',
  '....ooooo....',
];
/** The lights, two ways round (each bulb lit in one frame or the other, so they twinkle). */
const LIGHT_LETTERS = new Set(['r', 'u', 'a', 'W']);

function treeLights(frame: number): PixelCanvas {
  let n = 0;
  return fromRows(TREE, (letter) => {
    if (!LIGHT_LETTERS.has(letter)) return false;
    // The star at the top always shines; the bulbs take turns.
    if (letter === 'W') return true;
    n++;
    return n % 2 === frame;
  });
}

export function paintFestivalSeasonSprites(): SpriteSource[] {
  return [
    { key: FESTIVAL_SEASON_KEYS.basket, frames: [fromRows(BASKET)] },
    { key: FESTIVAL_SEASON_KEYS.pumpkin, frames: [fromRows(PUMPKIN)] },
    // Just the carved face and its candlelight, lit by itself at night.
    {
      key: FESTIVAL_SEASON_KEYS.pumpkinGlow,
      frames: [fromRows(PUMPKIN, (l) => l === 'f' || l === 'F')],
    },
    { key: FESTIVAL_SEASON_KEYS.tree, frames: [fromRows(TREE)] },
    { key: FESTIVAL_SEASON_KEYS.treeLights, frames: [treeLights(0), treeLights(1)] },
  ];
}
