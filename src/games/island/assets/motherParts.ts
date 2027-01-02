// The kid's mother: long chestnut hair parted at the side with a coral ribbon, a thick braid down her
// back, a coral dress with a cream collar and a cream shawl of a cardigan.
import { dressed, SLIM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type OverlayPixel } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

/** The cardigan open over the dress: its sleeves and edges cream, the dress between. */
const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'w' : 'a';
  if (x >= 6 && x <= 9) return y === 4 ? 'd' : c;
  return 'GJ'.includes(c) ? 'a' : 'A';
};
const back: Dresser = (c) => ('GJ'.includes(c) ? 'a' : 'A');
const side: Dresser = (c, x, y) => {
  if (y === 0) return x > 6 ? 'w' : 'a';
  if (x > 8 && y > 0) return c;
  return 'GJ'.includes(c) ? 'a' : 'A';
};

/** Long locks over her shoulders. */
// prettier-ignore
const LOCKS: readonly OverlayPixel[] = [
  [3, 13, 'o'], [4, 13, 'h'], [5, 13, 'h'], [4, 14, 'h'], [5, 14, 'H'], [4, 15, 'h'], [4, 16, 'H'],
  [12, 13, 'o'], [11, 13, 'H'], [10, 13, 'h'], [11, 14, 'h'], [10, 14, 'H'], [11, 15, 'H'],
];
/** The braid, over the cardigan's back (it never changes sides as she walks). */
// prettier-ignore
const BRAID: readonly OverlayPixel[] = [
  [7, 13, 'l'], [8, 13, 'H'], [7, 14, 'h'], [8, 14, 'h'], [7, 15, 'H'], [8, 15, 'l'],
  [7, 16, 'h'], [8, 16, 'H'], [7, 17, 'r'], [8, 17, 'd'], [7, 18, 'h'],
];

export const MOTHER_PARTS: CharacterParts = {
  frontHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '...oollhhhhoo...',
    '..ollhhhhhhhHo..',
    '..olhhhhhhhrro..',
    '.olhhhhhhhhrdHo.',
    '.olhhhhTTThhhHo.',
    '.olhhTssssTThHo.',
    '.ohhssssssssHHo.',
    '.ohhssssssssHHo.',
    '.ohhsXssssXsHHo.',
    '.oHhRissssiRHHo.',
    '..oHossssssoHo..',
  ],
  backHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '...oollhhhhoo...',
    '..ollhhhhhhhHo..',
    '..orrhhhhhhhHo..',
    '.ohdrhhhhhhhhHo.',
    '.ohlhhhhhhhhhHo.',
    '.ohhlhhhhhhhhHo.',
    '.ohhhlhhhhhHHHo.',
    '.ohhhhhhhhHhHHo.',
    '.oHhhHhhhHhhHHo.',
    '..oHhhHhhHhHHo..',
    '...ooHHhhHHoo...',
  ],
  sideHead: [
    EMPTY_ROW,
    '....ooooo.......',
    '..oollhhhoo.....',
    '.ollhhhhhhhho...',
    '.olhhhhhrrhho...',
    '.olhhhhhdrhho...',
    '.ohhhhhhhhTTo...',
    '.ohhhhhhhssso...',
    '.ohhhhhhsssso...',
    '.ohhhhhhsssso...',
    '.ohhhhHssXsso...',
    '.oHhhhHsRissso..',
    '..oHHHHosssSo...',
  ],
  ...dressed(SLIM, { front, back, side }),
  frontOverlay: LOCKS,
  backOverlay: BRAID,
  skirt: {
    front: ['...oqppppppPo...', '..oqpppPppPpPo..', '..oqpPpppPppPo..'],
    back: ['...oqppppppPo...', '..oqpppPppPpPo..', '..oqpPpppPppPo..'],
    side: ['....oqppppo.....', '...oqppppppo....', '...oqpPppPpo....'],
  },
};

export const MOTHER: VillagerCharacter = {
  name: 'mother',
  maps: buildCharacterMaps(MOTHER_PARTS),
  palette: {
    s: '#f6c49a',
    S: '#d8986e',
    h: '#8a4e30',
    H: '#5e3220',
    r: '#f47a62',
    w: '#fff8e8',
    a: '#f4e8d0',
    A: '#d4c0a0',
    J: '#e8705c',
    j: '#b84a44',
    p: '#e26a58',
    P: '#b04640',
    k: '#6a4230',
  },
};
