// The kid's father, a carpenter: short dark hair and a trimmed beard, a mustard shirt with the sleeves
// rolled, denim dungarees and a leather tool belt with a brass buckle.
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

/** The bib and its straps over the shirt, the belt round it all. */
const front: Dresser = (c, x, y) => {
  if (y === 5) return x === 7 || x === 8 ? 'y' : x === 11 ? 'B' : 'b';
  if (y === 0) return x >= 6 && x <= 9 ? 'H' : c;
  if (x === 5 || x === 10) return y < 3 ? 'A' : 'a';
  return y > 1 && x > 5 && x < 10 ? (x === 9 ? 'A' : 'a') : c;
};
const back: Dresser = (c, x, y) => {
  if (y === 5) return 'b';
  if (y === 4) return x > 3 && x < 12 ? 'a' : c;
  // (The straps, crossed.)
  return y > 0 && (x === 5 + y || x === 10 - y) ? 'A' : c;
};
const side: Dresser = (c, x, y) => {
  if (y === 5) return 'b';
  if (y === 0) return x > 6 ? 'H' : c;
  return y > 1 && x > 8 ? 'a' : c;
};

export const FATHER_PARTS: CharacterParts = {
  frontHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....ooooooo....',
    '...oollhhhhhoo..',
    '..ollhhhhhhhHo..',
    '..olhhhhhhhhHo..',
    '..ohhhhhhhThHo..',
    '..ohTTThTTsTHo..',
    '..ohssssssssHo..',
    '..ossssssssSSo..',
    '..ossXssssXsSo..',
    '..ohRissssiRHo..',
    '..ohhhhSShhhHo..',
  ],
  backHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....ooooooo.....',
    '..oollhhhhhoo...',
    '..olhhhhhhhhHo..',
    '..olhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhhhhhhhhHo..',
    '..ohhhhhhhhHHo..',
    '..oshhhhhhhHSo..',
    '..osHhhHhhHHSo..',
    '...ohHhHhHHHo...',
    '....oSssssSo....',
  ],
  sideHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooooo....',
    '..oolhhhhhhho...',
    '..olhhhhhhhho...',
    '..olhhhhhhhho...',
    '..ohhhhhhTTso...',
    '..ohhhhhTssso...',
    '..ohhhhssssso...',
    '..ohhSsssssso...',
    '..ohhSsssXsso...',
    '..oHhhssRissso..',
    '...oHhhhhhhho...',
  ],
  ...dressed(MEDIUM, { front, back, side }),
};

export const FATHER: VillagerCharacter = {
  name: 'father',
  maps: buildCharacterMaps(FATHER_PARTS),
  palette: {
    s: '#e8b080',
    S: '#c08054',
    h: '#4e342a',
    H: '#33201c',
    J: '#e8ae44',
    j: '#b47c28',
    a: '#5a80b0',
    A: '#3e5e8a',
    b: '#8a5630',
    B: '#64391e',
    y: '#ffd45c',
    p: '#567aa8',
    P: '#3a5882',
    k: '#5a3a28',
  },
};
