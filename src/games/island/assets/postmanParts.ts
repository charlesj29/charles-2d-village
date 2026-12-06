// The postman: a navy peaked cap with an orange band and a brass badge, a grey
// moustache, a deep-orange coat with a navy collar, front and hem, navy trousers
// and a brown mailbag slung across him; in the rain an orange hood over the cap.
// The same arm and leg geometry as everyone (see villagerParts.ts for the letters).
import { buildCharacterMaps, PLAYER_PARTS, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type OverlayPixel, type Rows } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

interface Heads {
  readonly front: Rows;
  readonly back: Rows;
  readonly side: Rows;
}

const CAP: Heads = {
  front: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooooo....',
    '...oLLCCCCCCo...',
    '..oLCCCyyCCCCo..',
    '..ocCCCyyCCCco..',
    '...orrrrrrrro...',
    '..ovvvvvvvvvvo..',
    '...ohssssssho...',
    '...osossssoso...',
    '...osossssoso...',
    '...osHhhhhHso...',
    '....ossSSsso....',
  ],
  back: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooooo....',
    '...oLLCCCCCCo...',
    '..oLCCCCCCCCCo..',
    '..ocCCCCCCCCco..',
    '...orrrrrrrro...',
    '...ohhhhhhhho...',
    '...ohHhhhhHho...',
    '...ohhhhhhhho...',
    '...oHhhhhhhHo...',
    '....ohhhhhho....',
    '.....oSssSo.....',
  ],
  side: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....ooooooo.....',
    '...oLLCCCCCo....',
    '..oLCCCCCCCyCo..',
    '..ocCCCCCCCCco..',
    '...orrrrrrrro...',
    '...ohhvvvvvvvvo.',
    '...ohhsssssoo...',
    '...ohhssssoso...',
    '...ohsssssosso..',
    '...ohsssshhhHo..',
    '....ohssssSo....',
  ],
};

const HOOD: Heads = {
  front: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '...ooLLCCCCoo...',
    '..oLLCCCCCCCCo..',
    '..oLCCccccCCCo..',
    '..oCCcooooccCo..',
    '..oCovvvvvvoCo..',
    '..oCossssssoCo..',
    '..oCosossosoCo..',
    '..oCosossosoCo..',
    '..oCosHhhHsoco..',
    '...occsSSscco...',
  ],
  back: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '...ooLLCCCCoo...',
    '..oLLCCCCCCCCo..',
    '..oLCCCCCCCCCo..',
    '..oCCCCCCCCCco..',
    '..oCCCCCCCCCco..',
    '..oCCCCCCCCcco..',
    '..oCCCCCCCCcco..',
    '..ocCCCCCCCcco..',
    '...occCCCccco...',
    '....occccco.....',
  ],
  side: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLCCCCoo....',
    '..oLCCCCCCCCo...',
    '..oLCCCCCCCcco..',
    '..oCCCCCCcooo...',
    '..oCCCCCcvvvvvo.',
    '..oCCCCcosssoo..',
    '..oCCCCcossoso..',
    '..oCCCccossosso.',
    '..ocCCccshhhHo..',
    '...occcccsSSo...',
  ],
};

/** The explorer's jacket as the coat: no backpack, a navy front and hem. */
const coat = (rows: Rows): string[] =>
  rows.map((row, y) => {
    const plain = row.replace(/b/g, 'J').replace(/B/g, 'j').replace(/y/g, 'n');
    return y === rows.length - 1 ? plain.replace(/j/g, 'N') : plain;
  });
/** From the front, with brass buttons down the navy. */
const buttoned = (rows: Rows): string[] =>
  coat(rows).map((row, y) => (y === 1 || y === 3 ? row.replace('nn', 'ny') : row));
/** From the side the explorer's pack is his mailbag, and the hem is navy. */
const withBag = (rows: Rows): string[] =>
  rows.map((row, y) => (y === rows.length - 1 ? row.replace(/j/g, 'N') : row));

/** The strap across him and the bag at his hip (rows from the head's top). */
// prettier-ignore
const FRONT_BAG: readonly OverlayPixel[] = [
  [5, 14, 'b'], [6, 15, 'b'], [7, 15, 'b'], [8, 16, 'b'], [9, 17, 'b'], [10, 17, 'b'],
  [10, 18, 'o'], [11, 18, 'o'], [12, 18, 'o'], [13, 18, 'o'],
  [9, 19, 'o'], [10, 19, 'b'], [11, 19, 'b'], [12, 19, 'b'], [13, 19, 'o'],
  [9, 20, 'o'], [10, 20, 'B'], [11, 20, 'y'], [12, 20, 'B'], [13, 20, 'o'],
  [10, 21, 'o'], [11, 21, 'o'], [12, 21, 'o'],
];
// prettier-ignore
const BACK_BAG: readonly OverlayPixel[] = [
  [10, 14, 'b'], [9, 15, 'b'], [8, 15, 'b'], [7, 16, 'b'], [6, 17, 'b'], [5, 17, 'b'],
  [2, 18, 'o'], [3, 18, 'o'], [4, 18, 'o'], [5, 18, 'o'],
  [2, 19, 'o'], [3, 19, 'b'], [4, 19, 'b'], [5, 19, 'b'], [6, 19, 'o'],
  [2, 20, 'o'], [3, 20, 'B'], [4, 20, 'B'], [5, 20, 'B'], [6, 20, 'o'],
  [3, 21, 'o'], [4, 21, 'o'], [5, 21, 'o'],
];

function parts(heads: Heads): CharacterParts {
  const { frontTorso, backTorso, sideTorso } = PLAYER_PARTS;
  return {
    frontHead: heads.front,
    backHead: heads.back,
    sideHead: heads.side,
    frontTorso: {
      stand: buttoned(frontTorso.stand),
      swing: buttoned(frontTorso.swing),
      pump: buttoned(frontTorso.pump),
    },
    backTorso: {
      stand: coat(backTorso.stand),
      swing: coat(backTorso.swing),
      pump: coat(backTorso.pump),
    },
    sideTorso: {
      stand: withBag(sideTorso.stand),
      forward: withBag(sideTorso.forward),
      back: withBag(sideTorso.back),
    },
    frontOverlay: FRONT_BAG,
    backOverlay: BACK_BAG,
  };
}

const COLOURS: Readonly<Record<string, string>> = {
  o: '#3a2416',
  s: '#f2c49e',
  S: '#cf9672',
  h: '#a8a4a6',
  H: '#7c787e',
  L: '#5a74ac',
  C: '#33477c',
  c: '#22305a',
  r: '#ec7426',
  v: '#1c2444',
  y: '#f4cc54',
  w: '#33477c',
  W: '#22305a',
  J: '#e8702a',
  j: '#b24c16',
  n: '#33477c',
  N: '#22305a',
  b: '#8a5a30',
  B: '#5c3a1c',
  p: '#33477c',
  P: '#22305a',
  k: '#2c2420',
};

/** The postman's everyday parts (the winter outfit wraps them up). */
export const POSTMAN_PARTS: CharacterParts = parts(CAP);

export const POSTMAN: VillagerCharacter = {
  name: 'postman',
  maps: buildCharacterMaps(POSTMAN_PARTS),
  palette: COLOURS,
};

/** The hood (and the cape's front) in orange, the cap's peak still showing under it. */
export const POSTMAN_IN_RAIN: VillagerCharacter = {
  name: 'postman in the rain',
  maps: buildCharacterMaps(parts(HOOD)),
  palette: { ...COLOURS, L: '#ff9c50', C: '#e8702a', c: '#b24c16', v: '#22305a', y: '#33477c' },
};
