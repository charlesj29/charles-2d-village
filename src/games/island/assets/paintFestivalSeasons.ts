// The festival's seasonal touches, set out at the foot of the festival poles: baskets of flowers
// for the spring blossom fair, carved pumpkins for the autumn harvest (their faces glow at night),
// and for the winter lantern night a little fir tree on the plaza hung with baubles and lights
// that twinkle, in a wooden tub (the glow and the lights are drawn again on their own, lit by
// themselves). All big enough to read at a glance beside the poles.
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
  // basket and flowers
  o: '#6a4022',
  b: '#dcac68',
  B: '#b07c40',
  p: '#ffb8d0',
  P: '#ea86aa',
  w: '#fffafc',
  v: '#c8a0e8',
  y: '#ffdc5a',
  g: '#7cc458',
  G: '#4a9448',
  // pumpkin
  e: '#9a4418',
  n: '#f4983c',
  N: '#d06f26',
  h: '#ffbf66',
  H: '#ffe0a0',
  s: '#5f8a34',
  S: '#8fbe50',
  f: '#ffe07a',
  F: '#ffb040',
  // fir tree
  d: '#173f30',
  t: '#2f7d50',
  T: '#1f5c40',
  l: '#4fa468',
  L: '#8fd08c',
  k: '#6a4630',
  r: '#f04a4a',
  u: '#6cb4f0',
  a: '#ffd040',
  W: '#fffbe0',
  c: '#c8563e',
  C: '#96382c',
  q: '#f8d070',
};

/** By day the pumpkins' carved face is dark holes (at night the glow is drawn over them). */
const CARVED: Readonly<Record<string, string>> = { f: '#5a2810', F: '#3e1a0a' };

function fromRows(
  rows: readonly string[],
  keep?: (letter: string) => boolean,
  colours: Readonly<Record<string, string>> = {},
): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex = colours[letter] ?? C[letter];
      if (hex && (!keep || keep(letter))) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}

// prettier-ignore
const BASKET = [
  '.....obo.....',
  '...obo.obo...',
  '..ob.PwP.bo..',
  '..bpPpywvyo..',
  '.pwpgPpvwvyG.',
  'GpPpyGwgvyyyg',
  'gGpgwywGgywGG',
  'obbbbbbbbbbBo',
  '.obBbBbBbBBo.',
  '.oBbBbBbBbBo.',
  '.obBbBbBbBBo.',
  '..ooooooooo..',
];
// prettier-ignore
const PUMPKIN = [
  '.....sS......',
  '......sgG....',
  '..eeensneee..',
  '.ehhnhnnnNNe.',
  'ehHffnnnffnNe',
  'ehhfFnnnfFnNe',
  'ehnnnnfnnnnNe',
  'ennfnnnnnfnNe',
  'ennfFfFfFfnNe',
  '.ennnfFfnNNe.',
  '..eeNNNNNee..',
];
// prettier-ignore
const TREE = [
  '........W........',
  '.......WaW.......',
  '........W........',
  '.......dLd.......',
  '......dLltd......',
  '.....dLlrtTd.....',
  '......dltTd......',
  '.....dLltatd.....',
  '....dLlttttTd....',
  '...dLrltlttuTd...',
  '....ddlttTTdd....',
  '....dLlltttTd....',
  '...dLltattltTd...',
  '..dLlttttlttrTd..',
  '..dTultttttTTTd..',
  '...ddLlttutTdd...',
  '..dLllttttttlTd..',
  '.dLltrttlttattTd.',
  'dLlltttlttttttuTd',
  'dTattttuttrttTTTd',
  '.dddTTTdTTTdTddd.',
  '....dddkkkddd....',
  '.....qccccCq.....',
  '.....CcqcCcC.....',
  '.....CccccCC.....',
  '......CCCCC......',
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
    { key: FESTIVAL_SEASON_KEYS.pumpkin, frames: [fromRows(PUMPKIN, undefined, CARVED)] },
    // Just the carved face and its candlelight, lit by itself at night.
    {
      key: FESTIVAL_SEASON_KEYS.pumpkinGlow,
      frames: [fromRows(PUMPKIN, (l) => l === 'f' || l === 'F')],
    },
    { key: FESTIVAL_SEASON_KEYS.tree, frames: [fromRows(TREE)] },
    { key: FESTIVAL_SEASON_KEYS.treeLights, frames: [treeLights(0), treeLights(1)] },
  ];
}
