// The village kids, drawn like the villagers: one pixel per letter, soft outlines, light from the upper
// left. The kid: a brown bob (with a fringe), a yellow dress with a white collar and a red sash tied
// in a bow at the back, white socks and red shoes. Three views (front, back, side facing left) of
// five frames: stand, two walk steps, throw (an arm up) and cheer (both arms up). In winter: a red
// coat, a blue knitted bobble hat and a yellow scarf (`WINTER_HAT`, `scarfed`).
// The friend (`kidFriendParts.ts`): short dark hair, a striped shirt and shorts; a green coat and an
// orange hat in winter.
// A row of headroom above the head leaves space for the bobble.
//   . transparent  o outline  j/h/H hair light/hair/shade  s/S skin/shade  X/i eyes  p cheeks
//   L/d/D dress light/dress/shade  w collar and socks  r/R sash and its bow  k shoes
//   (winter: f/F scarf  E/e hat  M/m cuff  u/U bobble)
// The parts are drawn without their outer edge; `outlined` adds it all round.
import type { PixelCanvas } from '@/shared/render/pixelCanvas';
import { letterColour } from './characterColours';
import { paintLetters } from './paintLetters';
import { PLAYER_PALETTE } from './playerPixels';

/** Frame order, as before (see `paintPlaymates.ts`). */
const FRAMES = { stand: 0, walk0: 1, walk1: 2, throw: 3, cheer: 4 } as const;
export type KidPaintView = 'front' | 'back' | 'side';

/** How one of the kids is drawn: letter rows without the outer edge, and the letters' colours. */
export interface KidLook {
  readonly heads: Readonly<Record<KidPaintView, readonly string[]>>;
  readonly bodies: Readonly<
    Record<KidPaintView, { readonly down: readonly string[]; readonly up: readonly string[] }>
  >;
  readonly legs: Readonly<
    Record<'front' | 'side', Readonly<Record<'stand' | 'walk0' | 'walk1', readonly string[]>>>
  >;
  readonly colours: Readonly<Record<string, string>>;
  /** The letters that change colour in winter clothes. */
  readonly winter: Readonly<Record<string, string>>;
}

const WIDTH = 14;
/** The head starts one row down (headroom for the winter hat's bobble). */
const HEAD_TOP = 1;

const COLOURS: Readonly<Record<string, string>> = {
  s: PLAYER_PALETTE.s ?? '#f8c8a0',
  S: PLAYER_PALETTE.S ?? '#d89870',
  j: '#b4754a',
  h: '#8f5735',
  H: '#683a22',
  p: '#f4a08e',
  L: '#ffe08a',
  d: '#f8c848',
  D: '#d49a2c',
  w: '#fffaf0',
  r: '#d8503c',
  R: '#b03a2c',
  k: '#c84c38',
};

// prettier-ignore
const HEADS: Readonly<Record<KidPaintView, readonly string[]>> = {
  front: [
    '....oooooo....',
    '...ohjjhhHo...',
    '..ohjhhhhhHo..',
    '..ohjhhhhhHo..',
    '..ohhhhhhhHo..',
    '..ohhsshhsHo..',
    '..ohsXssXsHo..',
    '..ohpissipHo..',
    '..ohsssssSHo..',
    '...oHoSSoHo...',
  ],
  back: [
    '....oooooo....',
    '...ohjjhhHo...',
    '..ohjhhhhhHo..',
    '..ohjhhhhhHo..',
    '..ohhhhhhhHo..',
    '..ohhhHhhhHo..',
    '..ohhhhhhhHo..',
    '..ohhHhhHhHo..',
    '..oHhhhhhHHo..',
    '...oHoSSoHo...',
  ],
  side: [
    '....oooooo....',
    '...ohjjhhHo...',
    '..ohhjhhhhHo..',
    '..ohhhhhhhHo..',
    '..ohhhhhhhHo..',
    '..osshhhhhHo..',
    '..osXssHhhHo..',
    '..osipsHhhHo..',
    '...ossSHhhHo..',
    '....ooSSoHo...',
  ],
};

// Bodies (rows 10-14): arms down at the sides; for the arm-up frames the arms come off and are
// drawn on with `ARMS_UP`.
// prettier-ignore
const BODIES: Readonly<Record<KidPaintView, { readonly down: readonly string[]; readonly up: readonly string[] }>> = {
  front: {
    down: ['....dwwwwD....', '...sLddddDs...', '...srrrrrrs...', '...SLddddDS...', '...LdddddDD...'],
    up: ['....dwwwwD....', '....LddddD....', '....rrrrrr....', '....LddddD....', '...LdddddDD...'],
  },
  back: {
    down: ['....ddddDD....', '...sLddddDs...', '...srrRRrrs...', '...SLdRRdDS...', '...LdddddDD...'],
    up: ['....ddddDD....', '....LddddD....', '....rrRRrr....', '....LdRRdD....', '...LdddddDD...'],
  },
  side: {
    down: ['....dwwddD....', '....LdssdD....', '....rrssrr....', '....LdSSdD....', '...LdddddDD...'],
    up: ['....dwwddD....', '....LddddD....', '....rrrrrr....', '....LddddD....', '...LdddddDD...'],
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
/** How far a coat sleeve covers a raised arm (the rest is the hand). */
const SLEEVE_LENGTH = 4;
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

/**
 * The knitted hat over the top of the head (the headroom and the first four rows of the head; the
 * hair shows under the cuff).
 */
// prettier-ignore
const WINTER_HAT: readonly string[] = [
  '.....oooo.....',
  '....ouuuUo....',
  '...oouUUUoo...',
  '..oEeEEeEEeo..',
  '..omMmMmMmMo..',
];
/** The scarf on the collar row, its end hanging down the front (none from behind). */
function scarfed(body: readonly string[], view: KidPaintView): string[] {
  const tailX = view === 'front' ? 8 : view === 'side' ? 5 : null;
  return body.map((bare, y) => {
    if (y === 0) return '...oFffffFo...';
    // Coat sleeves, down to the hands.
    const row = y < 3 ? bare.replaceAll('s', view === 'side' ? 'D' : 'd') : bare;
    if (y > 2 || tailX === null || !'dlLDrR'.includes(row[tailX] ?? '.')) return row;
    return row.slice(0, tailX) + (y === 1 ? 'f' : 'F') + row.slice(tailX + 1);
  });
}

/** The kid's letters for a view and frame (20 rows of `WIDTH`, outlined). */
export function kidRows(
  view: KidPaintView,
  frame: number,
  winter = false,
  look: KidLook = KID_LOOK,
): string[] {
  const armsUp = frame === FRAMES.throw || frame === FRAMES.cheer;
  const plainBody = look.bodies[view][armsUp ? 'up' : 'down'];
  const body = winter ? scarfed(plainBody, view) : plainBody;
  const legs = look.legs[view === 'side' ? 'side' : 'front'][legsOf(frame)];
  const head = ['.'.repeat(WIDTH), ...look.heads[view]];
  const hatted = winter ? [...WINTER_HAT, ...head.slice(WINTER_HAT.length)] : head;
  const grid = [...hatted, ...body, ...legs, '.'.repeat(WIDTH)].map((row) => [...row]);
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
  arms.forEach(([x, y], i) => {
    const row = grid[y + HEAD_TOP];
    if (row) row[x] = winter && i % RIGHT_ARM_UP.length < SLEEVE_LENGTH ? 'd' : 's';
  });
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

/** Winter clothes: the dress a red wool coat; a blue knitted hat with a white bobble; a yellow scarf. */
const WINTER: Readonly<Record<string, string>> = {
  L: '#de6458',
  d: '#c8443c',
  D: '#962f2c',
  r: '#7c2a28',
  R: '#64201f',
  E: '#4a78c4',
  e: '#34589a',
  M: '#4a78c4',
  m: '#34589a',
  u: '#fbfbf4',
  U: '#d0d4dc',
  f: '#f6c445',
  F: '#d49a28',
};

/** The kid of the house nearest the well. */
export const KID_LOOK: KidLook = {
  heads: HEADS,
  bodies: BODIES,
  legs: LEGS,
  colours: COLOURS,
  winter: WINTER,
};

export function paintKid(
  view: KidPaintView,
  frame: number,
  winter = false,
  look: KidLook = KID_LOOK,
): PixelCanvas {
  const palette = winter ? { ...look.colours, ...look.winter } : look.colours;
  return paintLetters(kidRows(view, frame, winter, look), WIDTH, (letter) =>
    letterColour(letter, palette),
  );
}
