// The night owl: a young angler. An olive bucket hat, short dark hair, a khaki
// fishing vest with pockets over a blue-and-white striped shirt (light-blue
// sleeves), dark trousers and green rubber boots; in the rain a dark-green rain
// jacket, hat on. The same arm and leg geometry as everyone (see villagerParts.ts).
import { COLOURED, withoutBackpack } from './characterTorsos';
import { buildCharacterMaps, PLAYER_PARTS, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type Rows } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const HEADS = {
  front: [
    EMPTY_ROW,
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '..ooLCCCCCCcoo..',
    '.oLLCCCCCCCCcco.',
    '..ohhsssssshho..',
    '..ohssssssssho..',
    '..ohsossssosho..',
    '..ohsossssosho..',
    '...osssSSssso...',
  ],
  back: [
    EMPTY_ROW,
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '....oLCCCCco....',
    '..ooLCCCCCCcoo..',
    '.oLLCCCCCCCCcco.',
    '..ohhhhhhhhhho..',
    '..ohHhhhhhhHho..',
    '..ohhhhhhhhhho..',
    '...oHhhhhhhHo...',
    '....oSssssSo....',
  ],
  side: [
    EMPTY_ROW,
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLCCCCo.....',
    '...oLCCCCCco....',
    '..ooLCCCCCCcoo..',
    '.oLLCCCCCCCCcco.',
    '..ohhhhsssso....',
    '..ohhhsssosso...',
    '..ohhhsssossso..',
    '..ohhhssssso....',
    '...ohhssSSso....',
  ],
} as const;

/** The arms are the outer columns of a front or back torso. */
const isArm = (x: number): boolean => x <= 3 || x >= 12;

/** From the front: sleeves, the vest (pockets where the explorer's straps were), the shirt's stripes. */
const front = (rows: Rows): string[] =>
  rows.map((row, y) =>
    [...row]
      .map((c, x) => {
        if (!COLOURED.test(c) || c === 's') return c;
        if (isArm(x)) return c === 'j' ? 'W' : 'w';
        if (x >= 6 && x <= 9) return y > 0 && y % 2 === 0 ? 'A' : 'a';
        if (c === 'b') return y === 2 || y === 3 ? 'B' : 'J';
        return c === 'w' ? 'a' : c === 'y' ? 'J' : c;
      })
      .join(''),
  );
/** From behind: the vest's back between the sleeves. */
const back = (rows: Rows): string[] =>
  rows.map((row) =>
    [...row]
      .map((c, x) => {
        if (!COLOURED.test(c) || c === 's') return c;
        if (isArm(x)) return c === 'j' ? 'W' : 'w';
        return c === 'B' ? 'j' : c === 'b' ? 'J' : c;
      })
      .join(''),
  );
const side = (rows: Rows): string[] => withoutBackpack(rows).map((row) => row.replace(/w/g, 'a'));

function parts(): CharacterParts {
  const { frontTorso: f, backTorso: b, sideTorso: s } = PLAYER_PARTS;
  return {
    frontHead: HEADS.front,
    backHead: HEADS.back,
    sideHead: HEADS.side,
    frontTorso: { stand: front(f.stand), swing: front(f.swing), pump: front(f.pump) },
    backTorso: { stand: back(b.stand), swing: back(b.swing), pump: back(b.pump) },
    sideTorso: { stand: side(s.stand), forward: side(s.forward), back: side(s.back) },
  };
}

const COLOURS: Readonly<Record<string, string>> = {
  o: '#3a2416',
  s: '#f6cca6',
  S: '#dc9c7a',
  h: '#4a2e1c',
  H: '#2e1c10',
  L: '#a8b478',
  C: '#7e8c4e',
  c: '#5a6436',
  J: '#c4ac78',
  j: '#94804e',
  B: '#8a7444',
  w: '#8cb4dc',
  W: '#5e86b4',
  a: '#f4f0e2',
  A: '#5a86c0',
  p: '#4a5c80',
  P: '#34425e',
  k: '#3e7a48',
};

/** The angler's parts (the winter outfit wraps them up). */
export const ANGLER_PARTS: CharacterParts = parts();
const MAPS = buildCharacterMaps(ANGLER_PARTS);

export const ANGLER: VillagerCharacter = { name: 'angler', maps: MAPS, palette: COLOURS };

/** The vest, the shirt and the sleeves under one dark-green rain jacket; darker boots. */
export const ANGLER_IN_RAIN: VillagerCharacter = {
  name: 'angler in a rain jacket',
  maps: MAPS,
  palette: {
    ...COLOURS,
    J: '#3e7254',
    j: '#2a5038',
    B: '#2a5038',
    w: '#3e7254',
    W: '#2a5038',
    a: '#3e7254',
    A: '#2a5038',
    k: '#2c3a30',
  },
};
