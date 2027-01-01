// The little pictures on your cottage's photo board, one for each of the journal's moments: eight pixels
// by five, so each is only its colours and one thing to know it by.
import { hexToRgba } from '@/shared/render/pixelCanvas';
import type { MomentId } from '../core/content/moments';

export const PHOTO_COLOURS = {
  N: hexToRgba('#1f2a54'), // night sky
  n: hexToRgba('#33437c'),
  b: hexToRgba('#9ed6f4'), // day sky
  B: hexToRgba('#4488cc'), // water
  w: hexToRgba('#ffffff'),
  W: hexToRgba('#d6e6f2'), // snow, steam
  s: hexToRgba('#8a94a8'), // storm clouds
  S: hexToRgba('#5c667e'),
  g: hexToRgba('#7cc054'), // grass
  G: hexToRgba('#3c7a44'),
  y: hexToRgba('#ffdc54'),
  o: hexToRgba('#f4943c'),
  O: hexToRgba('#c8642a'),
  r: hexToRgba('#e24e46'),
  p: hexToRgba('#ffa8c8'),
  v: hexToRgba('#a86cd4'),
  c: hexToRgba('#62e0f4'),
  m: hexToRgba('#5cd89a'), // the aurora's green
  k: hexToRgba('#3c2a28'),
  t: hexToRgba('#9a6436'), // wood
  T: hexToRgba('#e8c474'), // straw
  a: hexToRgba('#dca648'), // autumn grass
  l: hexToRgba('#f6e2b4'), // sand, cloth
  f: hexToRgba('#f4c49c'), // a face
} as const;

// prettier-ignore
export const MOMENT_PHOTOS: Readonly<Record<MomentId, readonly string[]>> = {
  storm: ['SssSSssS', 'sSSssSSs', 'nnnyynnn', 'nnyynnnn', 'GGGyGGGG'],
  snowfall: ['BwBBBwBB', 'BBBwBBBw', 'wBBBBwBB', 'BBwWWwBB', 'wwwwwwww'],
  geese: ['bbbbbbkb', 'bbbbkbbb', 'bbkbbbbb', 'bbbbkbbb', 'aaOaaakO'],
  picnic: ['ggpggggp', 'gggkwkgg', 'grwrwrwg', 'gwrwrwrg', 'pgggggpg'],
  fireflies: ['NnNNNNnN', 'NNyNNNNN', 'NNNNNyNN', 'NyNNNNNN', 'GGgGGGgG'],
  fox: ['NNNoNNoN', 'NNNooooN', 'oNNokokN', 'oooooowN', 'GoGGoGGG'],
  kite: ['bbbbbrbb', 'bwbbryrb', 'wwwbbrbb', 'bbbbwbbb', 'ggGwgggg'],
  harvest: ['llllGlll', 'lloOoOol', 'loyoOooO', 'looooOoO', 'llOoOoOl'],
  skating: ['WWWrrWWW', 'WWWffWWW', 'WWBBBBWW', 'bbbkkbbb', 'bbwwwwwb'],
  visitor: ['bbTTTTbb', 'bbrrrrbb', 'TTTTTTTT', 'bOfkfkOb', 'bOffffOb'],
  merchant: ['vwvwvwvw', 'vwvwvwvw', 'kbbbbbbk', 'krogyrck', 'tttttttt'],
  inn: ['kkWkkWkk', 'kWkkWkkk', 'kOooooOk', 'kwwwwwwk', 'ttwwwwtt'],
  campfire: ['NNNrNNNN', 'NNroNNNN', 'NNroyrNN', 'NroywoNN', 'llttttll'],
  festival: ['kNNNNNNk', 'rkkNNkky', 'NNokkcNN', 'NNNNNNNN', 'lTllTlTl'],
  lanterns: ['NNNNNNNN', 'NooNNNNN', 'NyyNNooN', 'BooBByyB', 'ByBBBooB'],
  glowingSea: ['NNNNNwNN', 'NNNNNNNN', 'BcwcBBBB', 'BBBBcwcc', 'ccBBBBBB'],
  meteorShower: ['NNNNNNNn', 'NwNNNnWN', 'NNNnWWNN', 'NNyWNNwN', 'GGGGGGGG'],
  northernLights: ['mNNvNNcN', 'mmNvvNcc', 'NmmNvvNc', 'NNmNNvNN', 'WWWWWWWW'],
  newYear: ['NNyNNNpN', 'NyryNpwp', 'NNyNNNpN', 'NNNNNNNN', 'nBrnnBpB'],
};
