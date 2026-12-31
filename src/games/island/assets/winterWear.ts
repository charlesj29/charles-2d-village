// Winter things to wear, drawn over any character's parts (playerFrames.ts): a knitted scarf
// wrapped round the neck (a little bulkier than the collar it covers) with its end hanging down
// the front, and a knitted hat with ribs, a turned-up cuff and a bobble on top, in place of the
// top of the head. Letters (free in every character's palette; each winter palette sets them):
//   f/F scarf/shade   e/E hat rib/knit   m/M cuff ribs   u/U bobble/shade
import type { CharacterParts } from './playerFrames';
import type { Rows } from './playerPixels';

/** Any letter that paints (not transparent, not outline). */
const COLOURED = /[^.o]/;

/** The hat over a head as wide as the explorer's (face from x 2 to 13): rows 0–8 of the head. */
// prettier-ignore
const WIDE_HAT = {
  front: [
    '................',
    '......oooo......',
    '.....ouuuUo.....',
    '....oouUUUoo....',
    '...oEeEEeEEeo...',
    '..oEEeEEeEEeEo..',
    '..oEEeEEeEEeEo..',
    '..omMmMmMmMmMo..',
    '..omMmMmMmMmMo..',
  ],
  side: [
    '................',
    '.....oooo.......',
    '....ouuuUo......',
    '...oouUUUoo.....',
    '..oEeEEeEEeo....',
    '..oEeEEeEEeEo...',
    '..oEeEEeEEeEo...',
    '..omMmMmMmMmo...',
    '..omMmMmMmMmMo..',
  ],
} as const;

/** The hat over a narrower head (face from x 3 to 12): rows 0–6 of the head. */
// prettier-ignore
const NARROW_HAT = {
  front: [
    '......oooo......',
    '.....ouuuUo.....',
    '....oouUUUoo....',
    '....oEeEEeEo....',
    '...oEEeEEeEEo...',
    '...omMmMmMmMo...',
    '...omMmMmMmMo...',
  ],
  side: [
    '.....oooo.......',
    '....ouuuUo......',
    '...oouUUUoo.....',
    '...oEeEEeEo.....',
    '...oEeEEeEEo....',
    '...omMmMmMmo....',
    '...omMmMmMmMo...',
  ],
} as const;

export type HatFit = 'wide' | 'narrow';

const HATS: Readonly<Record<HatFit, { readonly front: Rows; readonly side: Rows }>> = {
  wide: WIDE_HAT,
  narrow: NARROW_HAT,
};

/** A head with the knitted hat in place of its top rows (the face, the eyes, the rest kept). */
const hatted = (head: Rows, hat: Rows): string[] => [...hat, ...head.slice(hat.length)];

/**
 * The scarf on a torso's collar row (row 0), a pixel wider each side; its end hanging down the
 * front at `tailX` (none from behind). Only over coloured pixels: never past the outline.
 */
function scarfed(rows: Rows, tailX: number | null): string[] {
  const [collar = '', ...rest] = rows;
  const first = collar.indexOf('o');
  const last = collar.lastIndexOf('o');
  if (first < 1 || last <= first) return [...rows];
  const wrap = [...collar].map((c, x) => {
    if (x === first - 1 || x === last + 1) return 'o';
    if (x === first || x === last) return 'F';
    return x > first && x < last ? 'f' : c;
  });
  const body = rest.map((row, y) =>
    [...row]
      .map((c, x) => (x === tailX && y < 2 && COLOURED.test(c) ? (y === 1 ? 'F' : 'f') : c))
      .join(''),
  );
  return [wrap.join(''), ...body];
}

type Triple = CharacterParts['frontTorso'];
type Side = CharacterParts['sideTorso'];
const mapTriple = (t: Triple, f: (rows: Rows) => string[]): Triple => ({
  stand: f(t.stand),
  swing: f(t.swing),
  pump: f(t.pump),
});
const mapSide = (t: Side, f: (rows: Rows) => string[]): Side => ({
  stand: f(t.stand),
  forward: f(t.forward),
  back: f(t.back),
});

/** Where the scarf's end hangs: a little right of the middle from the front, at the chest from the side. */
const FRONT_TAIL_X = 9;
const SIDE_TAIL_X = 9;

/** A character wrapped up for winter: a scarf, and (if `hat`) a knitted hat over the head's top. */
export function wrappedUp(parts: CharacterParts, hat: HatFit | null = null): CharacterParts {
  const fit = hat ? HATS[hat] : null;
  return {
    ...parts,
    frontHead: fit ? hatted(parts.frontHead, fit.front) : parts.frontHead,
    backHead: fit ? hatted(parts.backHead, fit.front) : parts.backHead,
    sideHead: fit ? hatted(parts.sideHead, fit.side) : parts.sideHead,
    frontTorso: mapTriple(parts.frontTorso, (rows) => scarfed(rows, FRONT_TAIL_X)),
    backTorso: mapTriple(parts.backTorso, (rows) => scarfed(rows, null)),
    sideTorso: mapSide(parts.sideTorso, (rows) => scarfed(rows, SIDE_TAIL_X)),
  };
}

/** The colours of a scarf and a hat (each its colour, then its shade), for a winter palette. */
export function winterColours(
  scarf: readonly [string, string],
  hat?: { readonly knit: readonly [string, string]; readonly bobble: readonly [string, string] },
): Readonly<Record<string, string>> {
  const knit = hat?.knit ?? scarf;
  const bobble = hat?.bobble ?? scarf;
  // The knit in its colour with ribs of the shade; the cuff's ribs alternate the two.
  return {
    f: scarf[0],
    F: scarf[1],
    E: knit[0],
    e: knit[1],
    M: knit[0],
    m: knit[1],
    u: bobble[0],
    U: bobble[1],
  };
}
