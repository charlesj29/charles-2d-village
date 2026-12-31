// The villagers' bodies: three builds (slim, medium, stout), each drawn once in every arm pose, plain
// (`J` clothes with `G` light and `j`/`D` shade, `s`/`S` hands). A villager's file dresses one by
// changing letters with `dressed`.
import { BAKER_PARTS } from './bakerParts';
import type { CharacterParts } from './playerFrames';
import type { Rows } from './playerPixels';

export type Torsos = Pick<CharacterParts, 'frontTorso' | 'backTorso' | 'sideTorso'>;
type View = 'front' | 'back' | 'side';
/** The letter to paint instead at (x, y: the torso's row), given the plain one. Hands are left alone. */
export type Dresser = (letter: string, x: number, y: number) => string;

/** Any letter that paints, hands aside. */
const CLOTHES = /[^.osS]/;

const MEDIUM_FRONT = {
  stand: [
    '....ojJJJJjo....',
    '..oGJGJJJJJJjo..',
    '.oGJjGJJJJJjJjo.',
    '.oJJjJJJJJjjJjo.',
    '.osSjJJJJJjjSso.',
    '..oojDDDDDDjoo..',
  ],
  swing: [
    '....ojJJJJjo....',
    '..oGJGJJJJJJjo..',
    '.oGJjGJJJJJjJjo.',
    '.oJJjJJJJJjjsSo.',
    '.osSjJJJJJjjjo..',
    '..oojDDDDDDjo...',
  ],
  pump: [
    '....ojJJJJjo....',
    '..oGJGJJJJJJjo..',
    '.oGJjGJJJJJjsSo.',
    '.oJJjJJJJJjjjo..',
    '.oJjjJJJJJjjo...',
    '.osSojDDDDDDo...',
  ],
};

export const MEDIUM: Torsos = {
  frontTorso: MEDIUM_FRONT,
  backTorso: MEDIUM_FRONT,
  sideTorso: {
    stand: [
      '.....ojjJo......',
      '....oGGJJo......',
      '...ojJGJjJJo....',
      '...ojJGJjJJo....',
      '...ojjsSjJJo....',
      '....ojjjDDDo....',
    ],
    forward: [
      '.....ojjJo......',
      '....oGGJJo......',
      '...ojJJGJjJo....',
      '...ojJjJGJjo....',
      '...ojjjjsSjo....',
      '....ojjjDDDo....',
    ],
    back: [
      '.....ojjJo......',
      '....oGGJJo......',
      '...oGJjJJJJo....',
      '..oGJojJJJJo....',
      '..osSojjJJJo....',
      '....ojjjDDDo....',
    ],
  },
};

const SLIM_FRONT = {
  stand: [
    '.....oJJJjo.....',
    '...oGJGJJJjJo...',
    '..oGJjGJJJjjJo..',
    '..oJJjJJJJjjjo..',
    '..osSjJJJJjSso..',
    '...oojDDDDjoo...',
  ],
  swing: [
    '.....oJJJjo.....',
    '...oGJGJJJjJo...',
    '..oGJjGJJJjjJo..',
    '..oJJjJJJJjsSo..',
    '..osSjJJJJjjo...',
    '...oojDDDDjo....',
  ],
  pump: [
    '.....oJJJjo.....',
    '...oGJGJJJjJo...',
    '..oGJjGJJJjsSo..',
    '..oJJjJJJJjjo...',
    '..oJjjJJJJjo....',
    '..osSojDDDDo....',
  ],
};

export const SLIM: Torsos = {
  frontTorso: SLIM_FRONT,
  backTorso: SLIM_FRONT,
  sideTorso: {
    stand: [
      '.....ojjJo......',
      '....oGJJJo......',
      '....oJGJjJo.....',
      '....oJGJjJo.....',
      '....ojsSjJo.....',
      '....ojjDDDo.....',
    ],
    forward: [
      '.....ojjJo......',
      '....oGJJJo......',
      '....ojJGJjo.....',
      '....ojjJGJo.....',
      '....ojjjsSo.....',
      '....ojjDDDo.....',
    ],
    back: [
      '.....ojjJo......',
      '....oGJJJo......',
      '...oGJjJJJo.....',
      '...oGJojJJo.....',
      '...osSojJJo.....',
      '....ojjDDDo.....',
    ],
  },
};

/** Narrower legs, for the slim. */
export const SLIM_LEGS = {
  stand: [
    '....oqppppPo....',
    '....oqpoopPo....',
    '....opPooPPo....',
    '....oKkookko....',
    '....oooooooo....',
  ],
  step: [
    '....oqppppPo....',
    '....oqpoopPo....',
    '....opPooKko....',
    '....oKkooooo....',
    '....oooo........',
  ],
  stepHigh: [
    '....oqppppPo....',
    '....oqpooKko....',
    '....opPooooo....',
    '....oKko........',
    '....oooo........',
  ],
};

/** The baker's shape. `a`/`A` stay the front of the body (a bib, a shirt), `r`/`d` the collar. */
export const STOUT: Torsos = {
  frontTorso: BAKER_PARTS.frontTorso,
  backTorso: BAKER_PARTS.backTorso,
  sideTorso: BAKER_PARTS.sideTorso,
};

const dress = (rows: Rows, by: Dresser): string[] =>
  rows.map((row, y) => [...row].map((c, x) => (CLOTHES.test(c) ? by(c, x, y) : c)).join(''));

/** A build in a villager's clothes: the letters changed in every pose, view by view. */
export function dressed(plain: Torsos, by: Readonly<Record<View, Dresser>>): Torsos {
  const { frontTorso: f, backTorso: b, sideTorso: s } = plain;
  return {
    frontTorso: {
      stand: dress(f.stand, by.front),
      swing: dress(f.swing, by.front),
      pump: dress(f.pump, by.front),
    },
    backTorso: {
      stand: dress(b.stand, by.back),
      swing: dress(b.swing, by.back),
      pump: dress(b.pump, by.back),
    },
    sideTorso: {
      stand: dress(s.stand, by.side),
      forward: dress(s.forward, by.side),
      back: dress(s.back, by.side),
    },
  };
}
