// The travelling merchant off the boat: a wide plum hat with a gold band and a long feather, dark
// curls, gold earrings, a plum coat edged in gold over a cream waistcoat, and dark boots. The same
// arm and leg geometry as everyone (see villagerParts.ts for the letters; f/F the feather). What
// they carry on their back is a sprite of its own (paintMerchant.ts): it comes off at the stall.
import { withoutBackpack } from './characterTorsos';
import { buildCharacterMaps, PLAYER_PARTS, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type OverlayPixel, type Rows } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

/** The back of the coat: plain, no pack on it. */
const plain = (rows: Rows): string[] =>
  rows.map((row) => row.replace(/b/g, 'J').replace(/B/g, 'j'));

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

const { frontTorso, backTorso, sideTorso } = PLAYER_PARTS;

const MERCHANT_PARTS: CharacterParts = {
  frontHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '....orrrrrro....',
    '.oLLCCCCCCCCcco.',
    '.oooooooooooooo.',
    '...ohhhhhhhho...',
    '...ohhsssshho...',
    '...ohssssssho...',
    '...osossssoso...',
    '...osossssoso...',
    '...yossSSssoy...',
  ],
  backHead: [
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '....orrrrrro....',
    '.oLLCCCCCCCCcco.',
    '.oooooooooooooo.',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...oHhhhhhhHo...',
    '...oHhHhhHhHo...',
    '....oHHhhHHo....',
  ],
  sideHead: [
    '.f..............',
    '.fF.oooooo......',
    '..ffoLCCCCo.....',
    '...foLCCCco.....',
    '...orrrrrro.....',
    '.oLLCCCCCCCcco..',
    '.oooooooooooooo.',
    '...ohhhhsso.....',
    '...ohhhsssso....',
    '...ohhhsssso....',
    '...ohhssossso...',
    '...ohhysosSso...',
    '....ohhssso.....',
  ],
  frontTorso,
  backTorso: {
    stand: plain(backTorso.stand),
    swing: plain(backTorso.swing),
    pump: plain(backTorso.pump),
  },
  sideTorso: {
    stand: withoutBackpack(sideTorso.stand),
    forward: withoutBackpack(sideTorso.forward),
    back: withoutBackpack(sideTorso.back),
  },
  frontOverlay: FEATHER,
  backOverlay: FEATHER_BEHIND,
};

export const MERCHANT: VillagerCharacter = {
  name: 'merchant',
  maps: buildCharacterMaps(MERCHANT_PARTS),
  palette: {
    o: '#3a2416',
    s: '#d49a6a',
    S: '#a86c44',
    h: '#4a3028',
    H: '#2e1c18',
    L: '#b06aa0',
    C: '#8a4480',
    c: '#5e2c5a',
    r: '#e8b840',
    f: '#7ad0c0',
    F: '#3e948c',
    y: '#f4cc54',
    w: '#fff2d8',
    W: '#d8c4a0',
    J: '#8a4480',
    j: '#5e2c5a',
    b: '#e8b840',
    B: '#b08424',
    p: '#4a4660',
    P: '#322e46',
    k: '#2c2024',
  },
};
