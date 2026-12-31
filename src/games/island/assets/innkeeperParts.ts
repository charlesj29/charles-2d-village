// The innkeeper: auburn hair up in a bun under a cream band, loose curls at the cheeks, a long green
// dress and a white apron tied in a bow behind.
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import type { VillagerCharacter } from './villagerParts';

const BUN = [
  '......oooo......',
  '.....ohlhHo.....',
  '.....ohhhHo.....',
  '....ooHHHHoo....',
  '...ohllhhhhHo...',
  '..ohlhhhhhhhHo..',
  '..orrrrrrrrrdo..',
];

/** The apron over the dress: a bib, then all across. */
const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'w' : c;
  if (y === 1) return x >= 6 && x <= 9 ? 'a' : c;
  if (x < 5 || x > 10) return c;
  return x === 10 || (y === 4 && x > 5) ? 'A' : 'a';
};
/** Its straps from behind, and the bow. */
const back: Dresser = (c, x, y) => {
  if (y === 4 && x > 3 && x < 12) return x === 7 || x === 8 ? 'A' : 'a';
  if (y === 5 && (x === 6 || x === 9)) return 'a';
  return y > 0 && y < 4 && (x === 5 || x === 10) ? 'a' : c;
};
const side: Dresser = (c, x, y) => {
  if (y === 0 && x > 6) return 'w';
  if (y === 5) return x > 7 ? 'a' : c;
  return y > 1 && x > 8 && c === 'J' ? (x === 10 ? 'A' : 'a') : c;
};

const PARTS: CharacterParts = {
  frontHead: [
    ...BUN,
    '..ohhhTTTThhHo..',
    '..ohhsssssshHo..',
    '..ohssssssssHo..',
    '..ohsXssssXsHo..',
    '..ohRissssiRHo..',
    '..ohossssssoHo..',
  ],
  backHead: [
    ...BUN,
    '..ohhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhHhhHHo..',
    '..oHhhHhhhHHHo..',
    '...oHhhhhHHHo...',
    '....oSssssSo....',
  ],
  sideHead: [
    '..oooo..........',
    '.ohlhHo.........',
    '.ohhhHoooo......',
    '..oHHhllhhoo....',
    '...ohlhhhhhho...',
    '..ohlhhhhhhHo...',
    '..orrrrrrrrdo...',
    '..ohhhhhTTTso...',
    '..ohhhhhsssso...',
    '..ohhhhssssso...',
    '..ohhhHssXsso...',
    '..oHhhhsRissso..',
    '...oHhhosssSo...',
  ],
  ...dressed(MEDIUM, { front, back, side }),
  skirt: {
    front: ['..oqpaaaaaaAPo..', '..oqpaaaaaaAPo..', '..oPPAAAAAAAPo..'],
    back: ['..oqppppppppPo..', '..oqppqpppPpPo..', '..oPPPPPPPPPPo..'],
    side: ['...oqppppaao....', '...oqpppqpaAo...', '..oPPPPPPPAAo...'],
  },
};

export const INNKEEPER: VillagerCharacter = {
  name: 'innkeeper',
  maps: buildCharacterMaps(PARTS),
  palette: {
    s: '#fbcfa8',
    S: '#e0a27c',
    h: '#c4683a',
    H: '#904424',
    r: '#f8eabc',
    w: '#fdfcf6',
    a: '#fbf8f0',
    A: '#d6d4dd',
    J: '#5c9c72',
    j: '#3e7252',
    p: '#549268',
    P: '#3a6a4c',
    k: '#5a3c26',
  },
};
