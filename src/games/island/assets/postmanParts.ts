// The postman: a navy peaked cap with an orange band and a brass badge, a grey
// moustache, a deep-orange coat with a navy collar, front and hem, navy trousers
// and a brown mailbag slung across him; in the rain an orange hood over the cap.
// The same arm and leg geometry as everyone (see villagerParts.ts for the letters).
import { dressed, MEDIUM, type Dresser } from './characterBodies';
import { EXPLORER_PARTS } from './explorerParts';
import { buildCharacterMaps, type CharacterParts } from './playerFrames';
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
    '....oooooooo....',
    '..ooLLLCCCCCoo..',
    '..oLLCCyyCCCco..',
    '..oLCCCyyCCCco..',
    '..ooccccccccoo..',
    '...orrrrrrrdo...',
    '..oVvvvvvvvvvo..',
    '...ohTTTTTTho...',
    '...osXssssXso...',
    '...osissssiSo...',
    '...oRlhhhhlRo...',
    '....ossssSSo....',
  ],
  back: [
    EMPTY_ROW,
    '....oooooooo....',
    '..ooLLLCCCCCoo..',
    '..oLLCCCCCCCco..',
    '..oLCCCCCCCCco..',
    '..ooccccccccoo..',
    '...orrrrrrrdo...',
    '...ohhhhhhhHo...',
    '...ohlhhhhhHo...',
    '...ohhhhHhhHo...',
    '...osHhhhhHso...',
    '....oHhhhHHo....',
    '.....oSssSo.....',
  ],
  side: [
    EMPTY_ROW,
    '....ooooooo.....',
    '..ooLLLCCCCoo...',
    '..oLLCCCCCCyCo..',
    '..oLCCCCCCCyCo..',
    '..oocccccccco...',
    '...orrrrrrrdo...',
    '...ohhVvvvvvvvo.',
    '...ohhhTTTToo...',
    '...ohhsssXsso...',
    '...ohSsssissSo..',
    '...osssRslhhho..',
    '....osssssSo....',
  ],
};

const HOOD: Heads = {
  front: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '...ooLLCCCCoo...',
    '..oLLLCCCCCCCo..',
    '..oLCCccccCCco..',
    '..oCCcooooccCo..',
    '..oCovvvvvvoco..',
    '..oCoTTTTTToco..',
    '..oCosXssXsoco..',
    '..oCosissisoco..',
    '..ocolhhhhloco..',
    '...occsssscco...',
  ],
  back: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '...ooLLCCCCoo...',
    '..oLLLCCCCCCCo..',
    '..oLLCCCCCCCco..',
    '..oLCCCCCCCCco..',
    '..oCCCCCCCCCco..',
    '..oCCCCCCCCcco..',
    '..oCCCCcCCCcco..',
    '..ocCCCcCCCcco..',
    '...occCcCcccc...',
    '....occccco.....',
  ],
  side: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLCCCCoo....',
    '..oLLCCCCCCCo...',
    '..oLCCCCCCCcco..',
    '..oCCCCCCcooo...',
    '..oCCCCCcvvvvvo.',
    '..oCCCCcoTTToo..',
    '..oCCCCcossXso..',
    '..oCCCccossisso.',
    '..ocCCccsRlhho..',
    '...occcccssSo...',
  ],
};

/** A navy collar, front (brass buttons down it) and hem on the coat. */
const front: Dresser = (c, x, y) => {
  if (y === 0) return x >= 6 && x <= 9 ? 't' : c;
  if (y === 5) return 'N';
  return x === 7 || x === 8 ? (x === 8 && y % 2 === 1 ? 'y' : 't') : c;
};
const back: Dresser = (c, _x, y) => (y === 5 ? 'N' : y === 0 ? 't' : c);
/** From the side the explorer's pack is his mailbag. */
const side: Dresser = (c, _x, y) =>
  y === 0 ? 't' : c === 'y' ? 't' : y === 5 && 'jD'.includes(c) ? 'N' : c;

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
  const uniform = dressed(MEDIUM, { front, back, side });
  return {
    eyeRow: 9,
    frontHead: heads.front,
    backHead: heads.back,
    sideHead: heads.side,
    ...uniform,
    sideTorso: dressed({ ...MEDIUM, sideTorso: EXPLORER_PARTS.sideTorso }, { front, back, side })
      .sideTorso,
    frontOverlay: FRONT_BAG,
    backOverlay: BACK_BAG,
  };
}

const COLOURS: Readonly<Record<string, string>> = {
  s: '#f7caa4',
  S: '#d89c7a',
  h: '#b4b0b4',
  H: '#88848c',
  L: '#6a88c4',
  C: '#3e5694',
  c: '#2a3b6e',
  r: '#f58432',
  v: '#26305a',
  y: '#ffd860',
  t: '#3e5694',
  N: '#2a3b6e',
  J: '#f07c34',
  j: '#bc561c',
  b: '#96663a',
  B: '#684424',
  p: '#40558e',
  P: '#2c3c6a',
  k: '#3c2e2a',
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
  palette: { ...COLOURS, L: '#ffa860', C: '#f07c34', c: '#bc561c' },
};
