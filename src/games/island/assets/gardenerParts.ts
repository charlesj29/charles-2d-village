// The gardener: ginger hair under a red spotted headscarf knotted on top, freckles, a cream shirt,
// green dungarees and tall yellow rubber boots.
import { dressed, SLIM, SLIM_LEGS, type Dresser } from './characterBodies';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import type { VillagerCharacter } from './villagerParts';

const front: Dresser = (c, x, y) => {
  if (y === 0) return c;
  if (x === 5 || x === 10) return y < 3 ? 'A' : 'a';
  if (y === 2 && (x === 6 || x === 9)) return 'y';
  return y > 1 && x > 4 && x < 11 ? (x === 9 ? 'A' : 'a') : c;
};
const back: Dresser = (c, x, y) => {
  if (y > 3) return x > 3 && x < 12 ? 'a' : c;
  return y > 0 && (x === 5 + y || x === 10 - y) ? 'A' : c;
};
const side: Dresser = (c, x, y) => (y === 5 || (y > 1 && x > 8) ? 'a' : c);

const tallBoots = (rows: readonly string[]): string[] =>
  rows.map((row, y) => (y === 2 ? row.replace(/[pPq]/g, 'k') : row));

export const GARDENER_PARTS: CharacterParts = {
  frontHead: [
    '.....oo..oo.....',
    '....oLCooCco....',
    '.....oCCCco.....',
    '....oLLCCCco....',
    '...oLLCCCCCco...',
    '..oLLCCwCCCCco..',
    '..oLCCCCCCwCco..',
    '..ocwCCCCCCCco..',
    '.ohhTTTTTTTThHo.',
    '.ohhssssssssHHo.',
    '.ohhsXssssXsHHo.',
    '..ohRissssiRHo..',
    '...oossssssoo...',
  ],
  backHead: [
    '.....oo..oo.....',
    '....oLCooCco....',
    '.....oCCCco.....',
    '....oLLCCCco....',
    '...oLLCCCCCco...',
    '..oLCCCCwCCCco..',
    '..oLwCCCCCCCco..',
    '..ocCCCCCCwcco..',
    '.ohhccCCCCcchHo.',
    '.ohlhhcCCchhhHo.',
    '.ohhlhhcchhHHHo.',
    '..oHhhhhhhhHHo..',
    '...oHHssssHHo...',
  ],
  sideHead: [
    '......oo........',
    '.....oLCoo......',
    '......oCLCo.....',
    '....ooLCCoo.....',
    '...oLLCCCCco....',
    '..oLCCwCCCCco...',
    '..oLCCCCCCwco...',
    '..ocCCCCCCCco...',
    '.ohhcccTTTTso...',
    '.ohlhhhhsssso...',
    '.ohhhhHssXsso...',
    '..oHhhhsRissso..',
    '...oHHoosssSo...',
  ],
  ...dressed(SLIM, { front, back, side }),
  legs: {
    stand: tallBoots(SLIM_LEGS.stand),
    step: tallBoots(SLIM_LEGS.step),
    stepHigh: tallBoots(SLIM_LEGS.stepHigh),
  },
};

export const GARDENER: VillagerCharacter = {
  name: 'gardener',
  maps: buildCharacterMaps(GARDENER_PARTS),
  palette: {
    s: '#fbd0a8',
    S: '#dc9c74',
    R: '#ee9470',
    h: '#e08438',
    H: '#aa5622',
    L: '#f0645c',
    C: '#d8423e',
    c: '#a22c34',
    w: '#fff4e4',
    J: '#f6ecd4',
    j: '#d2bf9c',
    a: '#5c9a50',
    A: '#3f7438',
    y: '#ffd45c',
    p: '#56904a',
    P: '#3a6a34',
    k: '#e0a62c',
  },
};
