// The visitor off the boat: a traveller in a sage-green sun hat with a brown band, short auburn
// hair and freckles, a teal jacket, khaki trousers and a mustard backpack (the explorer's body, the
// pack kept: they're travelling). The same arm and leg geometry as everyone (see villagerParts.ts
// for the letters).
import { EXPLORER_PARTS } from './explorerParts';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const VISITOR_PARTS: CharacterParts = {
  ...EXPLORER_PARTS,
  frontHead: [
    EMPTY_ROW,
    '......oooo......',
    '....ooLLCCoo....',
    '...oLLLCCCCCo...',
    '...oLLCCCCCco...',
    '...orrrrrrrdo...',
    '.ooLLCCCCCCccoo.',
    'oLLCCCCCCCCCccco',
    '.oohTTTTTTTTHoo.',
    '..ohhhThhhThHo..',
    '..ohsXssssXsHo..',
    '..olSissssiSHo..',
    '..ohoRssssRoHo..',
  ],
  backHead: [
    EMPTY_ROW,
    '......oooo......',
    '....ooLLCCoo....',
    '...oLLLCCCCCo...',
    '...oLLCCCCCco...',
    '...orrrrrrrdo...',
    '.ooLLCCCCCCccoo.',
    'oLLCCCCCCCCCccco',
    '..ohhhhhhhhhHo..',
    '..ohlhhhhhhhHo..',
    '..ohhlhhhhhHHo..',
    '..ohhhhHhhHHHo..',
    '..oHhhHhhHhHHo..',
  ],
  sideHead: [
    EMPTY_ROW,
    '.....oooo.......',
    '...ooLLCCoo.....',
    '..oLLLCCCCCo....',
    '..oLLCCCCCco....',
    '..orrrrrrrdo....',
    '.oLLCCCCCCCcoo..',
    'oLLCCCCCCCCCcco.',
    '.oohhhhTTTTToo..',
    '..ohlhhhhsTso...',
    '..ohhhHssXsso...',
    '..ohhhHSsiSsso..',
    '..oHhhhosRsSo...',
  ],
};

export const VISITOR: VillagerCharacter = {
  name: 'visitor',
  maps: buildCharacterMaps(VISITOR_PARTS),
  palette: {
    s: '#fbcfa8',
    S: '#e0a27c',
    h: '#c06a38',
    H: '#8c4624',
    L: '#e8eec4',
    C: '#b6c688',
    c: '#849658',
    r: '#6a4630',
    y: '#ffe06a',
    w: '#fdfcf6',
    J: '#46aa98',
    j: '#2e7e72',
    b: '#dcb050',
    B: '#a8822e',
    p: '#988868',
    P: '#6e6248',
    k: '#5a3c26',
  },
};
