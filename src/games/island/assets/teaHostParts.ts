// The tea house's host: black hair with a straight fringe, a topknot held by a red pin, an indigo robe
// crossed over a cream collar and a wide rose sash.
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import type { VillagerCharacter } from './villagerParts';

/** The robe's collar crossing down to the sash; paler cuffs to its wide sleeves. */
const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'w' : c;
  if (y === 4 && x > 4 && x < 11) return x === 10 ? 'B' : 'b';
  if (y < 4 && (x === 5 + y || (y < 2 && x === 10 - y))) return 'w';
  return y === 3 && (x < 4 || x > 11) ? 'a' : c;
};
/** The sash's bow behind. */
const back: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'w' : c;
  if ((y === 3 || y === 5) && (x === 6 || x === 9)) return 'B';
  if (y > 2 && x > 5 && x < 10) return 'b';
  if (y === 4 && x > 4 && x < 11) return 'B';
  return y === 3 && (x < 4 || x > 11) ? 'a' : c;
};
const side: Dresser = (c, x, y) => {
  if (y === 0) return x > 6 ? 'w' : c;
  if (y === 4) return x > 7 || x < 5 ? 'b' : c;
  return y < 3 && x === 10 ? 'w' : c;
};

export const TEA_HOST_PARTS: CharacterParts = {
  frontHead: [
    '......oooo......',
    '.....olhhHo.....',
    '...rrohhhHorr...',
    '....ooHHHHoo....',
    '...ollhhhhhHo...',
    '..ollhhhhhhhHo..',
    '..olhhhhhhhhHo..',
    '..ohhhhhhhhhHo..',
    '..ohTTTTTTTTHo..',
    '..ohssssssssHo..',
    '..ohsXssssXsHo..',
    '..ohRissssiRHo..',
    '..oHossssssoHo..',
  ],
  backHead: [
    '......oooo......',
    '.....olhhHo.....',
    '...rrohhhHorr...',
    '....ooHHHHoo....',
    '...ollhhhhhHo...',
    '..olhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhhhhhHo..',
    '..ohhhhhhhhhHo..',
    '..ohhhhhhhhHHo..',
    '..ohhhhhhhhHHo..',
    '..oHHHHHHHHHHo..',
    '...ooSssssSoo...',
  ],
  sideHead: [
    '...oooo.........',
    '..olhhHo........',
    '.rohhhHorr......',
    '...oHHHooo......',
    '...ollhhhhoo....',
    '..ollhhhhhhho...',
    '..olhhhhhhhho...',
    '..ohhhhhhhhho...',
    '..ohhhhhTTTso...',
    '..ohhhhssssso...',
    '..ohhhHssXsso...',
    '..ohhhHsRissso..',
    '..oHHHHosssSo...',
  ],
  ...dressed(MEDIUM, { front, back, side }),
  skirt: {
    front: ['...oqpppPppPo...', '...oqpppPppPo...', '...oaaaaAaaAo...'],
    back: ['...oqppppppPo...', '...oqpppPppPo...', '...oaaaaAaaAo...'],
    side: ['....oqpppPo.....', '....oqpppPo.....', '....oaaaaAo.....'],
  },
};

export const TEA_HOST: VillagerCharacter = {
  name: 'tea house host',
  maps: buildCharacterMaps(TEA_HOST_PARTS),
  palette: {
    s: '#f8d0a4',
    S: '#d49e74',
    h: '#3c3444',
    H: '#262030',
    l: '#5c5470',
    r: '#e0483e',
    w: '#fff6e4',
    J: '#4e62a8',
    j: '#364680',
    a: '#8ea4dc',
    A: '#6a80bc',
    b: '#ec94a4',
    B: '#c0667e',
    p: '#485a9c',
    P: '#323f74',
    k: '#54382c',
  },
};
