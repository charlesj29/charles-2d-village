// The village kid, drawn like the villagers: one pixel per letter, chunky dark outlines, a skin
// shade, two-pixel-wide limbs. A brown bob (with a fringe), a yellow dress with a white collar and
// a red sash bow at the back, white socks and red shoes. Three views (front, back, side facing
// left) of five frames: stand, two walk steps, throw (an arm up) and cheer (both arms up).
//   . transparent  o outline  h/H hair/shade  s/S skin/shade  p cheeks  d/D dress/shade
//   w collar and socks  r sash  k shoes
// The parts are drawn without their outer edge; `outlined` adds it all round.
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';
import { PLAYER_PALETTE } from './playerPixels';

/** Frame order, as before (see `paintPlaymates.ts`). */
const FRAMES = { stand: 0, walk0: 1, walk1: 2, throw: 3, cheer: 4 } as const;
export type KidPaintView = 'front' | 'back' | 'side';

const WIDTH = 14;
const HEIGHT = 19;

const COLOURS: Readonly<Record<string, string>> = {
  o: PLAYER_PALETTE.o ?? '#3a2416',
  s: PLAYER_PALETTE.s ?? '#f8c8a0',
  S: PLAYER_PALETTE.S ?? '#d89870',
  h: '#8a5233',
  H: '#6a3c22',
  p: '#f4a49c',
  d: '#f6c445',
  D: '#d49a28',
  w: '#fff4e6',
  r: '#d8503c',
  k: '#c2553f',
};

// prettier-ignore
const HEADS: Readonly<Record<KidPaintView, readonly string[]>> = {
  front: [
    '....oooooo....',
    '...ohhhhhho...',
    '..ohhHhhhhho..',
    '..ohhhhhhHho..',
    '..ohhhhhhhho..',
    '..ohssssssho..',
    '..ohsossosho..',
    '..ohpsssspho..',
    '..ohsssSssho..',
    '...oooSSooo...',
  ],
  back: [
    '....oooooo....',
    '...ohhhhhho...',
    '..ohhHhhhhho..',
    '..ohhhhhhHho..',
    '..ohhhhhhhho..',
    '..ohHhhhhhho..',
    '..ohhhhhhHho..',
    '..ohhhhhhhho..',
    '..oHhhhhhhHo..',
    '...oooSSooo...',
  ],
  side: [
    '....oooooo....',
    '...ohhhhhho...',
    '..ohhhhHhhho..',
    '..ohhhhhhhho..',
    '..osshhhhhho..',
    '..ossssHhhho..',
    '..osossshhho..',
    '..opsssshhho..',
    '...osSsshho...',
    '....ooSSoo....',
  ],
};

// Bodies (rows 10-14): arms down at the sides; for the arm-up frames the arms come off and are
// drawn on with `ARMS_UP`.
// prettier-ignore
const BODIES: Readonly<Record<KidPaintView, { readonly down: readonly string[]; readonly up: readonly string[] }>> = {
  front: {
    down: ['....dwwwwd....', '...sdddddds...', '...sdddddds...', '...sDddddDs...', '...DddddddD...'],
    up: ['....dwwwwd....', '....dddddd....', '....dddddd....', '....DddddD....', '...DddddddD...'],
  },
  back: {
    down: ['....dddddd....', '...sdddddds...', '...sddrrdds...', '...sDrddrDs...', '...DddddddD...'],
    up: ['....dddddd....', '....dddddd....', '....ddrrdd....', '....DrddrD....', '...DddddddD...'],
  },
  side: {
    down: ['....dwwddd....', '....ddssdd....', '....ddssdd....', '....DdssdD....', '...DddddddD...'],
    up: ['....dwwddd....', '....dddddd....', '....dddddd....', '....DddddD....', '...DddddddD...'],
  },
};

/** Raised arms as [x, y] skin pixels (the hand at the top), clear of the head's outline. */
const RIGHT_ARM_UP: readonly (readonly [number, number])[] = [
  [10, 10],
  [11, 10],
  [12, 10],
  [12, 9],
  [12, 8],
  [12, 7],
];
const LEFT_ARM_UP = RIGHT_ARM_UP.map(([x, y]) => [WIDTH - 1 - x, y] as const);
/** From the side (facing left): thrown forward and up, or raised straight up. */
const SIDE_THROW: readonly (readonly [number, number])[] = [
  [5, 11],
  [4, 11],
  [3, 11],
  [2, 11],
  [2, 10],
  [1, 10],
];
const SIDE_CHEER: readonly (readonly [number, number])[] = [
  [7, 10],
  [8, 10],
  [7, 9],
  [8, 9],
  [8, 8],
  [9, 8],
  [9, 7],
];

// Legs (rows 15-17; the outline below the shoes comes from `outlined`).
// prettier-ignore
const LEGS: Readonly<Record<'front' | 'side', Readonly<Record<'stand' | 'walk0' | 'walk1', readonly string[]>>>> = {
  front: {
    stand: ['....ww..ww....', '....ww..ww....', '....kk..kk....'],
    walk0: ['....ww..ww....', '....kk..ww....', '........kk....'],
    walk1: ['....ww..ww....', '....ww..kk....', '....kk........'],
  },
  side: {
    stand: ['.....wwww.....', '.....wwww.....', '....kkkkk.....'],
    walk0: ['.....ww.ww....', '....ww...ww...', '...kk....kk...'],
    walk1: ['......www.....', '......ww......', '.....kkk......'],
  },
};

const legsOf = (frame: number): 'stand' | 'walk0' | 'walk1' =>
  frame === FRAMES.walk0 ? 'walk0' : frame === FRAMES.walk1 ? 'walk1' : 'stand';

/** The kid's letters for a view and frame (rows of `WIDTH`, `HEIGHT` of them, outlined). */
export function kidRows(view: KidPaintView, frame: number): string[] {
  const armsUp = frame === FRAMES.throw || frame === FRAMES.cheer;
  const body = BODIES[view][armsUp ? 'up' : 'down'];
  const legs = LEGS[view === 'side' ? 'side' : 'front'][legsOf(frame)];
  const grid = [...HEADS[view], ...body, ...legs, '.'.repeat(WIDTH)].map((row) => [...row]);
  const arms =
    view === 'side'
      ? frame === FRAMES.throw
        ? SIDE_THROW
        : frame === FRAMES.cheer
          ? SIDE_CHEER
          : []
      : frame === FRAMES.throw
        ? RIGHT_ARM_UP
        : frame === FRAMES.cheer
          ? [...RIGHT_ARM_UP, ...LEFT_ARM_UP]
          : [];
  for (const [x, y] of arms) {
    const row = grid[y];
    if (row) row[x] = 's';
  }
  return outlined(grid).map((row) => row.join(''));
}

/** The outer edge: every empty pixel beside a drawn one (not diagonally) becomes outline. */
function outlined(grid: string[][]): string[][] {
  const drawn = (x: number, y: number): boolean => {
    const letter = grid[y]?.[x];
    return letter !== undefined && letter !== '.' && letter !== 'o';
  };
  return grid.map((row, y) =>
    row.map((letter, x) =>
      letter === '.' && (drawn(x - 1, y) || drawn(x + 1, y) || drawn(x, y - 1) || drawn(x, y + 1))
        ? 'o'
        : letter,
    ),
  );
}

/**
 * Winter clothes: the dress becomes a red wool coat (the white collar a little fur trim), and the
 * top of the bob a blue woolly hat.
 */
const WINTER: Readonly<Record<string, string>> = { d: '#c8403c', D: '#96302c' };
const HAT: Readonly<Record<string, string>> = { h: '#4a78c4', H: '#34589a' };
/** The hat covers the hair down to this row. */
const HAT_ROWS = 3;

export function paintKid(view: KidPaintView, frame: number, winter = false): PixelCanvas {
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  kidRows(view, frame).forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex =
        (winter && y < HAT_ROWS ? HAT[letter] : undefined) ??
        (winter ? WINTER[letter] : undefined) ??
        COLOURS[letter];
      if (hex) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}
