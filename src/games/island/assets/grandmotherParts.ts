// The grandmother: small and round, white hair in a bun, gold spectacles, a lilac shawl with a fringe
// pinned over a long plum dress.
import { dressed, STOUT, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

/** The shawl over her shoulders and arms (its fringe on row 3), the dress under it. */
const shawl: Dresser = (c, x, y) => {
  if (y > 3) return 'awr'.includes(c) ? 'J' : 'AWd'.includes(c) ? 'j' : c;
  if (y === 3) return x % 2 === 0 ? 'w' : 'W';
  return 'dAWj'.includes(c) ? 'W' : 'w';
};
/** Pinned with a gold brooch. */
const front: Dresser = (c, x, y) =>
  y === 1 && (x === 7 || x === 8)
    ? 'y'
    : y > 0 && y < 4 && (x === 7 || x === 8)
      ? 'W'
      : shawl(c, x, y);

export const GRANDMOTHER_PARTS: CharacterParts = {
  frontHead: [
    EMPTY_ROW,
    '......oooo......',
    '.....olhhHo.....',
    '.....ohhhHo.....',
    '....ooHHHHoo....',
    '...olllhhhhHo...',
    '..ollhhhhhhhHo..',
    '..olhhHTTHhhHo..',
    '..ohHTssssTHHo..',
    '..ohssssssssHo..',
    '..ohyXyssyXyHo..',
    '..ohRissssiRHo..',
    '...oossssssoo...',
  ],
  backHead: [
    EMPTY_ROW,
    '......oooo......',
    '.....olhhHo.....',
    '.....ohhhHo.....',
    '....ooHHHHoo....',
    '...olhhHhhhHo...',
    '..olhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhhhhHHo..',
    '..ohhhhHhhhHHo..',
    '..oHhhHhhHhHHo..',
    '...oHHhhhhHHo...',
    '....oSssssSo....',
  ],
  sideHead: [
    EMPTY_ROW,
    '..oooo..........',
    '.ohlhHo.........',
    '.ohhhHoooo......',
    '..oHHhllhhoo....',
    '...ohlhhhhhho...',
    '..ohlhhhhhhHo...',
    '..ohhhhhTTTso...',
    '..ohhhhhsssso...',
    '..ohhhhssssso...',
    '..ohhyyyyXyso...',
    '..oHhhhsRissso..',
    '...oHHoosssSo...',
  ],
  ...dressed(STOUT, { front, back: shawl, side: shawl }),
  skirt: {
    front: ['..oqppppppppPo..', '..oqppqpppPpPo..', '..oPPPPPPPPPPo..'],
    back: ['..oqppppppppPo..', '..oqppqpppPpPo..', '..oPPPPPPPPPPo..'],
    side: ['...oqpppppPo....', '...oqppqpppPo...', '...oPPPPPPPPo...'],
  },
};

export const GRANDMOTHER: VillagerCharacter = {
  name: 'grandmother',
  maps: buildCharacterMaps(GRANDMOTHER_PARTS),
  palette: {
    s: '#fbd0b0',
    S: '#dca486',
    h: '#ece8ee',
    H: '#b8b2c4',
    l: '#ffffff',
    w: '#c8a4dc',
    W: '#9c76b8',
    y: '#e8b84c',
    J: '#8a4a78',
    j: '#64325a',
    p: '#84466f',
    P: '#5c2e50',
    k: '#4a3038',
  },
};
