// Old Tom, who keeps the animals: stout, a brown flat cap, bushy brows and a grey-brown beard, blue
// denim overalls with brass buttons over a red shirt; in the rain a dark green oilskin and black boots.
import { dressed, STOUT, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const CAP = [
  EMPTY_ROW,
  EMPTY_ROW,
  '....oooooooo....',
  '...oLLLCCCCCo...',
  '..oLLCCCCCCCco..',
  '..oLCCCCCCCcco..',
  '..ooccccccccoo..',
];

/** The beard over the collar; the bib and its straps (`b`), buttoned on; the shirt beside them. */
const overallsFront: Dresser = (c, x, y) => {
  if (y === 0) return 'rd'.includes(c) ? 'h' : c;
  if (!'aArd'.includes(c)) return c;
  if (y === 1) return x === 5 || x === 10 ? 'b' : x > 5 && x < 10 ? (x < 9 ? 'h' : 'H') : 'J';
  if (y === 2) return x === 5 || x === 10 ? 'y' : x > 5 && x < 10 ? 'n' : c === 'A' ? 'j' : 'J';
  return c === 'A' ? 'B' : 'b';
};
/** From behind: the straps cross into the overalls' back. */
const overallsBack: Dresser = (c, x, y) => {
  if (y === 0) return c === 'r' ? 'J' : c;
  if ('waAW'.includes(c)) return y === 5 ? 'B' : 'b';
  return y === 5 || (y === 4 && x > 3 && x < 12) ? 'b' : c;
};
const overallsSide: Dresser = (c, _x, y) =>
  y === 0 && c === 'r'
    ? 'h'
    : y === 1 && 'ra'.includes(c)
      ? 'h'
      : c === 'a'
        ? 'b'
        : c === 'A'
          ? 'B'
          : c;

export const TOM_PARTS: CharacterParts = {
  eyeRow: 9,
  frontHead: [
    ...CAP,
    '..ohTTTTTTTTHo..',
    '..ohHHssssHHHo..',
    '..ohsXssssXsHo..',
    '..ohRisSSsiRHo..',
    '..ohlhhHHhhlHo..',
    '...olhhhhhhHo...',
  ],
  backHead: [
    ...CAP,
    '..ohhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhhhhHHo..',
    '..osHhhhhhhHso..',
    '...oHhhhhHHHo...',
    '....oSssssSo....',
  ],
  sideHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....ooooooo.....',
    '...oLLLCCCCo....',
    '..oLLCCCCCCCo...',
    '..oLCCCCCCCCcoo.',
    '..oocccccccccco.',
    '..ohhhsTTTTToo..',
    '..ohhhsssHHso...',
    '..ohhSsssXsso...',
    '..ohhhssRissSo..',
    '..oHhhhlhhhhso..',
    '...oHhhhhhhHo...',
  ],
  ...dressed(STOUT, { front: overallsFront, back: overallsBack, side: overallsSide }),
};

const MAPS = buildCharacterMaps(TOM_PARTS);

const COLOURS: Readonly<Record<string, string>> = {
  h: '#96866f',
  H: '#6c5e50',
  s: '#f5c6a0',
  S: '#d49876',
  L: '#b48a5e',
  C: '#8c6842',
  c: '#64482e',
  J: '#d25442',
  j: '#a0392e',
  b: '#5079b8',
  B: '#385a94',
  y: '#f6d050',
  p: '#4a70ac',
  P: '#34528a',
  k: '#56381f',
};

export const TOM: VillagerCharacter = { name: 'Old Tom', maps: MAPS, palette: COLOURS };

export const TOM_IN_RAIN: VillagerCharacter = {
  name: 'Old Tom in an oilskin',
  maps: MAPS,
  palette: {
    ...COLOURS,
    J: '#48785e',
    j: '#305643',
    b: '#48785e',
    B: '#305643',
    n: '#5c8c70',
    y: '#d8c070',
    p: '#3e6a52',
    P: '#2a4c3a',
    k: '#33333a',
  },
};
