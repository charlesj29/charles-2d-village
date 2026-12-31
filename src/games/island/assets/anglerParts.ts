// The night owl: a young angler. An olive bucket hat over tousled dark hair, a khaki fishing vest with
// pockets over a blue-and-white striped shirt (light-blue sleeves), dark trousers and green rubber
// boots; in the rain a dark-green rain jacket, hat on.
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const HAT = [
  EMPTY_ROW,
  EMPTY_ROW,
  '.....oooooo.....',
  '....oLLLCCCo....',
  '...oLLLCCCCco...',
  '...oLLCCCCCco...',
  '..oLLCCCCCCcco..',
  '.oLLCCCCCCCccco.',
];

const SLEEVE: Readonly<Record<string, string>> = { G: 'w', J: 'w', j: 'W' };
const isArm = (x: number): boolean => x <= 3 || x >= 12;

const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'a' : c;
  if (isArm(x)) return SLEEVE[c] ?? c;
  if (x >= 6 && x <= 9) return y % 2 === 0 ? 'A' : 'a';
  // The vest's pockets.
  if ((x === 5 || x === 10) && y === 3) return 'B';
  return c;
};
const back: Dresser = (c, x) => (isArm(x) ? (SLEEVE[c] ?? c) : c);
/** From the side: the sleeve (its light, middle and shade) over the vest, the shirt in front. */
const side: Dresser = (c, x, y) => {
  if (y === 0) return 'a';
  if (c === 'G') return 'w';
  return x === 10 && y > 1 && y < 5 && c === 'J' ? (y % 2 === 0 ? 'A' : 'a') : c;
};

/** The angler's parts (the winter outfit wraps them up). */
export const ANGLER_PARTS: CharacterParts = {
  frontHead: [
    ...HAT,
    '..ohhTTTTTThHo..',
    '..ohhhThhThhHo..',
    '..ohsXssssXsHo..',
    '..ohsissssisHo..',
    '...oRssssssRo...',
  ],
  backHead: [
    ...HAT,
    '..ohhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhHhhhHo..',
    '..oHhhhhhhHHHo..',
    '...oHoSssSoHo...',
  ],
  sideHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLLCCCo.....',
    '..oLLLCCCCco....',
    '..oLLCCCCCco....',
    '.ooLCCCCCCcco...',
    '.oLLCCCCCCCccco.',
    '..ohhhhhTTTToo..',
    '..ohlhhhhsTso...',
    '..ohhhHssXsso...',
    '..oHhhHssissso..',
    '...oHhHsRsSo....',
  ],
  ...dressed(MEDIUM, { front, back, side }),
};
const MAPS = buildCharacterMaps(ANGLER_PARTS);

const COLOURS: Readonly<Record<string, string>> = {
  s: '#fad0aa',
  S: '#e0a27e',
  h: '#5c3a24',
  H: '#3c2416',
  L: '#b8c684',
  C: '#8f9e5a',
  c: '#66723c',
  J: '#d2ba84',
  j: '#a48c58',
  B: '#8a7444',
  w: '#98c0e8',
  W: '#6892c4',
  a: '#f8f5ea',
  A: '#6a98d2',
  p: '#52668e',
  P: '#3a4968',
  k: '#478a54',
};

export const ANGLER: VillagerCharacter = { name: 'angler', maps: MAPS, palette: COLOURS };

/** The vest, the shirt and the sleeves under one dark-green rain jacket; darker boots. */
export const ANGLER_IN_RAIN: VillagerCharacter = {
  name: 'angler in a rain jacket',
  maps: MAPS,
  palette: {
    ...COLOURS,
    J: '#48805f',
    j: '#305a42',
    B: '#305a42',
    w: '#589070',
    W: '#305a42',
    a: '#48805f',
    A: '#48805f',
    k: '#33443a',
  },
};
