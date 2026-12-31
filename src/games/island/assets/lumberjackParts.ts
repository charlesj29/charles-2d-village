// The lumberjack: a big, broad-shouldered, friendly uncle. A dark red beanie with a ribbed cuff, bushy
// brows, a full brown beard down over his collar, a red-and-black plaid shirt with braces, brown work
// trousers and boots; in the rain a mustard rain jacket, beanie on. (`t` is the plaid's dark line.)
import { dressed, STOUT, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const BEANIE = [
  EMPTY_ROW,
  '....oooooooo....',
  '...oLLLCCCCCo...',
  '..oLLCCCCCCCco..',
  '..oLCCCCCCCcco..',
  '..oMmMmMmMmMmo..',
  '..oMmMmMmMmMmo..',
];

/** Dark lines down every third column and across one row. */
const plaid = (c: string, x: number, y: number): string =>
  'GJ'.includes(c) && (x % 3 === 1 || y === 3) ? 't' : c;
/** Everything the stout body wears in front or behind becomes shirt. */
const shirt = (c: string): string =>
  c === 'a' || c === 'w' ? 'J' : c === 'A' || c === 'W' ? 'j' : c === 'r' || c === 'd' ? 'J' : c;

const front: Dresser = (c, x, y) => {
  if (y === 0) return 'rd'.includes(c) ? 'h' : c;
  if (y === 1 && x > 4 && x < 11) return x === 7 ? 'l' : x > 8 ? 'H' : 'h';
  if (y === 2 && (x === 7 || x === 8)) return 'H';
  if (y === 5) return 'j';
  return (x === 4 || x === 11) && y < 5 ? 'b' : plaid(shirt(c), x, y);
};
const back: Dresser = (c, x, y) => {
  if (y === 5) return 'j';
  return (x === 5 || x === 10) && y > 0 ? 'b' : plaid(shirt(c), x, y);
};
const side: Dresser = (c, x, y) => {
  if (y === 0) return 'rd'.includes(c) ? 'h' : c;
  if (y === 1 && 'rda'.includes(c)) return 'h';
  if (y === 5) return 'j';
  return plaid(shirt(c), x, y);
};

const PARTS: CharacterParts = {
  eyeRow: 9,
  frontHead: [
    ...BEANIE,
    '..ohTTTTTTTTHo..',
    '..ohHHssssHHHo..',
    '..ohsXssssXsHo..',
    '..ohRisSSsiRHo..',
    '..ohhlhHHhlhHo..',
    '..ohlhhhhhhhHo..',
  ],
  backHead: [
    ...BEANIE,
    '..ohhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhhhhHHo..',
    '..oHhhhhhhhHHo..',
    '..oHhhhhhHhHHo..',
    '...oHHhhhHHHo...',
  ],
  sideHead: [
    EMPTY_ROW,
    '...oooooooo.....',
    '..oLLLCCCCCo....',
    '..oLLCCCCCCCo...',
    '..oLCCCCCCCco...',
    '..oMmMmMmMmMo...',
    '..oMmMmMmMmMo...',
    '..ohhhsTTTTTo...',
    '..ohhhsssHHso...',
    '..ohhhsssXsso...',
    '..ohhhhsRissSo..',
    '..oHhhhlhhhhSo..',
    '..oHhlhhhhhhHo..',
  ],
  ...dressed(STOUT, { front, back, side }),
};

const COLOURS: Readonly<Record<string, string>> = {
  s: '#f6c29a',
  S: '#d29472',
  h: '#9a5e30',
  H: '#6a3e1e',
  L: '#ec6a58',
  C: '#c43c32',
  c: '#902a22',
  M: '#b03228',
  m: '#84241c',
  r: '#cc4434',
  J: '#d84638',
  j: '#9a2a24',
  t: '#4a2228',
  b: '#6a4626',
  p: '#7c6042',
  P: '#58422d',
  k: '#4a3422',
};

const MAPS = buildCharacterMaps(PARTS);

export const LUMBERJACK: VillagerCharacter = { name: 'lumberjack', maps: MAPS, palette: COLOURS };

/** A plain mustard rain jacket over the plaid and the braces. */
export const LUMBERJACK_IN_RAIN: VillagerCharacter = {
  name: 'lumberjack in a rain jacket',
  maps: MAPS,
  palette: { ...COLOURS, J: '#e8b844', j: '#b28228', t: '#dcaa3a', b: '#cc982e' },
};
