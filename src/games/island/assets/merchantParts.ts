// The travelling merchant off the boat: a wide plum hat with a gold band and a long feather, dark
// curls, gold earrings, a plum coat edged in gold over a cream waistcoat, and dark boots. The same
// arm and leg geometry as everyone (see villagerParts.ts for the letters; f/F the feather). What
// they carry on their back is a sprite of its own (paintMerchant.ts): it comes off at the stall.
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type OverlayPixel } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

/** The coat open over a cream waistcoat, edged in gold; a gold cuff of a hem behind. */
const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 'w' : c;
  if (x === 6 || x === 9) return 'b';
  if (x === 7 || x === 8) return x === 8 && y % 2 === 0 ? 'B' : 'w';
  return c;
};
const back: Dresser = (c, x, y) => (y === 5 && x > 4 && x < 11 ? 'b' : c);
const side: Dresser = (c, x, y) =>
  y === 0 && x > 6 ? 'w' : x === 10 && y > 1 && c === 'J' ? 'b' : c;

/** The feather in the hat, from the front (on its own: it never changes sides as they walk). */
// prettier-ignore
const FEATHER: readonly OverlayPixel[] = [
  [11, 4, 'f'], [12, 3, 'f'], [12, 2, 'f'], [13, 2, 'F'], [13, 1, 'f'], [14, 1, 'F'], [14, 0, 'f'],
];
const COLUMNS = 16;
const FEATHER_BEHIND: readonly OverlayPixel[] = FEATHER.map(([x, y, letter]) => [
  COLUMNS - 1 - x,
  y,
  letter,
]);

const MERCHANT_PARTS: CharacterParts = {
  frontHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLLCCCo....',
    '....oLLCCCco....',
    '....orrrrrdo....',
    '.ooLLLCCCCCccoo.',
    'oLLCCCCCCCCCccco',
    '.oohTTTTTTTTHoo.',
    '..ohhhTTTThhHo..',
    '..ohlsssssshHo..',
    '..ohsXssssXsHo..',
    '..oHsissssisHo..',
    '..oyoRssssRoyo..',
  ],
  backHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLLCCCo....',
    '....oLLCCCco....',
    '....orrrrrdo....',
    '.ooLLLCCCCCccoo.',
    'oLLCCCCCCCCCccco',
    '.oohhhhhhhhhHoo.',
    '..ohlhhhhhhhHo..',
    '..ohhlhhHhhhHo..',
    '..oHhhHhhHhHHo..',
    '..ohHhhHhhHhHo..',
    '...oHHhHhhHHo...',
  ],
  sideHead: [
    '.f..............',
    '.fF.oooooo......',
    '..ffoLLCCCo.....',
    '...foLCCCco.....',
    '...orrrrrdo.....',
    '.ooLLCCCCCccoo..',
    'oLLCCCCCCCCCcco.',
    '..oohhhhTTTToo..',
    '..ohlhhhhTTso...',
    '..ohhhhhsssso...',
    '..ohhhHssXsso...',
    '..oHhhyssissso..',
    '...oHhHsRsSo....',
  ],
  ...dressed(MEDIUM, { front, back, side }),
  // The coat's tails, open in front.
  skirt: {
    front: ['..oGJjbppbjJjo..', '..oGJjPppPjJjo..'],
    back: ['..oGJJJjJJJjjo..', '..oGJJjooJJjjo..'],
    side: ['...oGJJJJbpo....', '..oJJJjjbppo....'],
  },
  frontOverlay: FEATHER,
  backOverlay: FEATHER_BEHIND,
};

export const MERCHANT: VillagerCharacter = {
  name: 'merchant',
  maps: buildCharacterMaps(MERCHANT_PARTS),
  palette: {
    s: '#dca676',
    S: '#b67a50',
    h: '#5a3c34',
    H: '#3a2520',
    L: '#c680b6',
    C: '#9c5292',
    c: '#6c3468',
    r: '#f0c24a',
    f: '#88decc',
    F: '#48a498',
    y: '#ffd860',
    w: '#fff6e0',
    J: '#9c5292',
    j: '#6c3468',
    b: '#f0c24a',
    B: '#b88c2c',
    p: '#565270',
    P: '#3b3754',
    k: '#3a2c30',
  },
};
