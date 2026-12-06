// The lumberjack: a big, broad-shouldered, friendly uncle. A dark red beanie with a ribbed cuff, bushy
// brows, a full brown beard down over his collar, a red-and-black plaid shirt with
// braces, brown work trousers and boots; in the rain a mustard rain jacket, beanie
// on. The same arm and leg geometry as everyone (see villagerParts.ts for the letters;
// q is the plaid's dark line).
import { COLOURED, withoutBackpack } from './characterTorsos';
import { buildCharacterMaps, PLAYER_PARTS, type CharacterParts } from './playerFrames';
import { EMPTY_ROW, type Rows } from './playerPixels';
import type { VillagerCharacter } from './villagerParts';

const HEADS = {
  front: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '...oLLCCCCCCo...',
    '...oLCCCCCCco...',
    '..orRrRrRrRrro..',
    '..ohssssssssho..',
    '..ohHHssssHHho..',
    '..ohsossssosho..',
    '..ohsossssosho..',
    '..ohhhsSSshhho..',
    '..ohhhhhhhhhho..',
  ],
  back: [
    EMPTY_ROW,
    EMPTY_ROW,
    '.....oooooo.....',
    '....oLLCCCCo....',
    '...oLLCCCCCCo...',
    '...oLCCCCCCco...',
    '..orRrRrRrRrro..',
    '..ohhhhhhhhhho..',
    '..ohHhhhhhhHho..',
    '..ohhhhhhhhhho..',
    '..oHhhhhhhhhHo..',
    '...ohhhhhhhho...',
    '....oSssssSo....',
  ],
  side: [
    EMPTY_ROW,
    EMPTY_ROW,
    '....oooooo......',
    '...oLLCCCCo.....',
    '..oLLCCCCCCo....',
    '..oLCCCCCCCco...',
    '..orRrRrRrRro...',
    '..ohhhhssssso...',
    '..ohhhhsHHsso...',
    '..ohhhhssosso...',
    '..ohhhsssossso..',
    '..ohhhhhhhhSo...',
    '...ohhhhhhho....',
  ],
} as const;

/**
 * A broad build: square shoulders and a wide middle, a pixel wider each side than everyone's
 * (the shoulder row, the row under it and the belt row; the arms' rows are left as they are).
 */
const broad = (rows: readonly string[], shoulder: string): string[] =>
  rows.map((row, y) => {
    if (y === 0) return row.replace(/^.{3}o(.{8})o.{3}$/, `..o${shoulder}$1${shoulder}o..`);
    if (y !== 1 && y !== 5) return row;
    const left = row.startsWith('..o') ? '.oj' + row.slice(3) : row;
    return left.endsWith('o..') ? left.slice(0, -3) + 'jo.' : left;
  });

/** Plaid on the shirt (J): dark lines down every third column and across one row. */
const plaid = (rows: readonly string[]): string[] =>
  rows.map((row, y) =>
    [...row].map((c, x) => (c === 'J' && (x % 3 === 1 || y === 3) ? 'q' : c)).join(''),
  );
/** From the front: the beard comes down over the collar and the buttons. */
const front = (rows: Rows): string[] =>
  plaid(
    rows.map((raw, y) => {
      const row = raw.replace(/y/g, 'J');
      if (y === 0) return '...ohhhhhhhho...';
      if (y === 1) return row.slice(0, 6) + 'hHHh' + row.slice(10);
      if (y === 2) return row.slice(0, 7) + 'hh' + row.slice(9);
      return row;
    }),
  );
/** From behind: braces down the plaid. */
const back = (rows: Rows): string[] =>
  plaid(
    rows.map((row, y) =>
      [...row.replace(/b/g, 'J').replace(/B/g, 'j')]
        .map((c, x) => ((x === 5 || x === 10) && y > 0 && y < 5 && COLOURED.test(c) ? 'b' : c))
        .join(''),
    ),
  );
/**
 * As broad from the side: a pixel more chest in front and more back behind (the shirt's rows and
 * the belt), the arm and hand moving out with the edge they hang at; the beard over the collar.
 */
const broadSide = (rows: readonly string[]): string[] =>
  rows.map((row, y) => {
    if (y === 0) return row.replace(/.o(h{3})o./, 'oj$1ho');
    const body = y === 5 ? 'j' : 'J';
    const cells = [...row];
    const first = cells.findIndex((c) => c !== '.');
    const last = cells.findLastIndex((c) => c !== '.');
    const backmost = cells.indexOf(body);
    const frontmost = cells.lastIndexOf(body);
    if (first < 1 || backmost < 0 || last + 1 >= cells.length) return row;
    // Out at the front: everything past the last bit of shirt moves one on.
    const front = [...cells.slice(0, frontmost + 1), body, ...cells.slice(frontmost + 1, last + 1)];
    // And at the back: everything before the first bit of shirt moves one back.
    const widened = [
      ...cells.slice(0, first - 1),
      ...front.slice(first, backmost),
      body,
      ...front.slice(backmost),
    ];
    return widened.join('').padEnd(row.length, '.');
  });

/** From the side: the beard in front, a brace down his side. */
const side = (rows: Rows): string[] =>
  plaid(
    broadSide(
      withoutBackpack(rows).map((row, y) => (y === 0 ? row.replace('jjw', 'hhh') : row)),
    ).map((row, y) =>
      y > 0 && y < 5 && row[6] === 'J' ? row.slice(0, 6) + 'b' + row.slice(7) : row,
    ),
  );

function parts(): CharacterParts {
  const { frontTorso: f, backTorso: b, sideTorso: s } = PLAYER_PARTS;
  return {
    frontHead: HEADS.front,
    backHead: HEADS.back,
    sideHead: HEADS.side,
    frontTorso: {
      stand: broad(front(f.stand), 'j'),
      swing: broad(front(f.swing), 'j'),
      pump: broad(front(f.pump), 'j'),
    },
    backTorso: {
      stand: broad(back(b.stand), 'j'),
      swing: broad(back(b.swing), 'j'),
      pump: broad(back(b.pump), 'j'),
    },
    sideTorso: { stand: side(s.stand), forward: side(s.forward), back: side(s.back) },
  };
}

const COLOURS: Readonly<Record<string, string>> = {
  o: '#3a2416',
  s: '#f0b890',
  S: '#c88a68',
  h: '#8a5228',
  H: '#5c3418',
  L: '#e2584a',
  C: '#b8342a',
  c: '#84221a',
  r: '#842218',
  R: '#a02c22',
  J: '#cc3a2e',
  j: '#8c2420',
  q: '#2c2224',
  b: '#5a3a20',
  B: '#3e2814',
  w: '#cc3a2e',
  p: '#6c5238',
  P: '#4c3826',
  k: '#3a2a1e',
};

const MAPS = buildCharacterMaps(parts());

export const LUMBERJACK: VillagerCharacter = { name: 'lumberjack', maps: MAPS, palette: COLOURS };

/** A plain mustard rain jacket over the plaid and the braces. */
export const LUMBERJACK_IN_RAIN: VillagerCharacter = {
  name: 'lumberjack in a rain jacket',
  maps: MAPS,
  palette: { ...COLOURS, J: '#dcaa3a', j: '#a87a22', q: '#dcaa3a', b: '#c8962e', B: '#a87a22' },
};
