// The village kids, drawn like the villagers: one pixel per letter, chunky dark outlines, a skin
// shade, two-pixel-wide limbs. The kid: a brown bob (with a fringe), a yellow dress with a white collar and
// a red sash bow at the back, white socks and red shoes. Three views (front, back, side facing
// left) of five frames: stand, two walk steps, throw (an arm up) and cheer (both arms up). In
// winter: a red coat, a blue knitted bobble hat and a yellow scarf (`WINTER_HAT`, `scarfed`).
// The friend (`kidFriendParts.ts`): short dark hair, a striped shirt and shorts; a green coat and an
// orange hat in winter.
// A row of headroom above the head leaves space for the bobble.
//   . transparent  o outline  h/H hair/shade  s/S skin/shade  p cheeks  d/D dress/shade
//   w collar and socks  r sash  k shoes  (winter: f/F scarf  E/e hat  M/m cuff  u/U bobble)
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
const HEIGHT = 20;
/** The head starts one row down (headroom for the winter hat's bobble). */
const HEAD_TOP = 1;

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
  return body.map((row, y) => {
    if (y === 0) return '...oFffffFo...';
    if (y > 2 || tailX === null || !'dl'.includes(row[tailX] ?? '.')) return row;
    return row.slice(0, tailX) + (y === 1 ? 'f' : 'F') + row.slice(tailX + 1);
  });
}

/** The kid's letters for a view and frame (rows of `WIDTH`, `HEIGHT` of them, outlined). */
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
  for (const [x, y] of arms) {
    const row = grid[y + HEAD_TOP];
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

/** Winter clothes: the dress a red wool coat; a blue knitted hat with a white bobble; a yellow scarf. */
const WINTER: Readonly<Record<string, string>> = {
  d: '#c8403c',
  D: '#96302c',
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
  const canvas = createPixelCanvas(WIDTH, HEIGHT);
  kidRows(view, frame, winter, look).forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex = (winter ? look.winter[letter] : undefined) ?? look.colours[letter];
      if (hex) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}
