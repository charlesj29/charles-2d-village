// The visitor off the boat: a traveller in a sage-green sun hat with a brown band, short auburn
// hair and freckles, a teal jacket, khaki trousers and a mustard backpack (the explorer's body, the
// pack kept: they're travelling). The same arm and leg geometry as everyone (see villagerParts.ts
// for the letters).
import { buildCharacterMaps, PLAYER_PARTS, type CharacterParts } from './playerFrames';
import { EMPTY_ROW } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const VISITOR_PARTS: CharacterParts = {
  ...PLAYER_PARTS,
  frontHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '....orrrrrro....',
    '..oLLCCCCCCcco..',
    '..oooooooooooo..',
    '...ohhsssshho...',
    '...ohsSssSsho...',
    '...osossssoso...',
    '...osssSSssso...',
    '....osssssso....',
  ],
  backHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '....orrrrrro....',
    '..oLLCCCCCCcco..',
    '..oooooooooooo..',
    '...ohhhhhhhho...',
    '...ohHhhhhHho...',
    '...ohhhhhhhho...',
    '...oHhhhhhhHo...',
    '....oSssssSo....',
  ],
  sideHead: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLCCCCo.....',
    '...oLCCCCco.....',
    '...orrrrrro.....',
    '.oLLCCCCCCCcco..',
    '..ooooooooooo...',
    '...ohhhsssso....',
    '...ohhhsssssso..',
    '...ohhssossso...',
    '...ohhsssSso....',
    '....ohhssso.....',
  ],
};

export const VISITOR: VillagerCharacter = {
  name: 'visitor',
  maps: buildCharacterMaps(VISITOR_PARTS),
  palette: {
    o: '#3a2416',
    s: '#f8c8a0',
    S: '#d89870',
    h: '#b0582c',
    H: '#7c3a1c',
    L: '#dce4b4',
    C: '#a8b878',
    c: '#76864c',
    r: '#5a3a24',
    v: '#76864c',
    y: '#f8d040',
    w: '#f8f8f0',
    W: '#c8c8d4',
    J: '#3a9a8a',
    j: '#287064',
    b: '#d4a444',
    B: '#9a7424',
    p: '#8a7a5a',
    P: '#62563e',
    k: '#4a3020',
  },
};
