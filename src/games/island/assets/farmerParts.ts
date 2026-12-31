// The keeper of the gardens: a slim old man in a wide straw hat with a red band, white brows, beard and
// moustache, a green coat with brass buttons and a belt; in the rain a slate-blue raincoat, hat on.
import { dressed, SLIM, SLIM_LEGS } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const HAT = [
  EMPTY_ROW,
  '.....oooooo.....',
  '....oLLLCCCo....',
  '....oLLCCCco....',
  '....orrrrrdo....',
  '.ooLLLCCCCCccoo.',
  'oLLCCCCCCCCCccco',
];

export const FARMER_PARTS: CharacterParts = {
  eyeRow: 9,
  frontHead: [
    ...HAT,
    '...ohTTTTTTHo...',
    '...oswwsswwso...',
    '...osXssssXso...',
    '...osissssiSo...',
    '...owwWSSWwwo...',
    '....owwwwwWo....',
  ],
  backHead: [
    ...HAT,
    '...ohhhhhhhHo...',
    '...ohlhhhhhHo...',
    '...ohhhhHhhHo...',
    '...osHhhhhHso...',
    '....oHhhhHHo....',
    '.....oSssSo.....',
  ],
  sideHead: [
    EMPTY_ROW,
    '....oooooo......',
    '...oLLLCCCo.....',
    '...oLLCCCco.....',
    '...orrrrrdo.....',
    'ooLLLCCCCCccoo..',
    'oLLCCCCCCCCCccco',
    '..oohhhTTTToo...',
    '...ohhhsswwso...',
    '...ohhsssXsso...',
    '...ohhSssisSso..',
    '...ohhswwwWWo...',
    '....ohwwwwWo....',
  ],
  ...dressed(SLIM, {
    front: (c, x, y) => {
      if (y === 0) return x >= 6 && x <= 9 ? (x === 9 ? 'W' : 'w') : c;
      if (y === 1 && (x === 7 || x === 8)) return 'w';
      if (y === 5) return x === 7 ? 'y' : 'b';
      if (x === 7 && y > 1) return y % 2 === 0 ? 'y' : 'j';
      return c;
    },
    back: (c, _x, y) => (y === 5 ? 'b' : c),
    side: (c, x, y) => (y === 0 && x > 6 ? 'w' : y === 5 && c === 'D' ? 'b' : c),
  }),
  legs: SLIM_LEGS,
};

const MAPS = buildCharacterMaps(FARMER_PARTS);

const COLOURS: Readonly<Record<string, string>> = {
  h: '#ccccd4',
  H: '#a0a0ae',
  s: '#f5c8a2',
  S: '#d69a78',
  w: '#fbfaf4',
  W: '#cfd2de',
  L: '#fbeab0',
  C: '#e6c878',
  c: '#b89448',
  r: '#cc4434',
  y: '#f6d050',
  J: '#569a46',
  j: '#37702f',
  b: '#8a5a30',
  p: '#7c6448',
  P: '#594631',
  k: '#5a3a22',
};

export const FARMER: VillagerCharacter = { name: 'farmer', maps: MAPS, palette: COLOURS };

export const FARMER_IN_RAIN: VillagerCharacter = {
  name: 'farmer in a raincoat',
  maps: MAPS,
  palette: {
    ...COLOURS,
    J: '#6690ba',
    j: '#43658c',
    b: '#43658c',
    y: '#f0d890',
    p: '#54789e',
    P: '#3a5678',
    k: '#33333d',
  },
};
