// The explorer's colours, and what every character shares: the size of the letter maps (16 px wide)
// and the legs. Drawn in a chunky handheld-RPG style: a big head and cap (about half the height), a
// short body, swinging arms. Original design in the user's colours: orange cap and jacket, dark brown
// hair, brown backpack. The explorer's head and body are in `explorerParts.ts`; `playerFrames.ts`
// assembles the parts into 16×24 animation frames: head (13 rows) + torso with arms (6) + legs (5).
// Letters: see `villagerParts.ts`; lights and deep shades not named here: `characterColours.ts`.

export const PLAYER_PALETTE: Readonly<Record<string, string>> = {
  L: '#ffcf86',
  C: '#f79436',
  c: '#cf6420',
  V: '#ec7f2a',
  v: '#b9501a',
  y: '#ffe06a',
  l: '#8f5a30',
  h: '#69401f',
  H: '#472814',
  s: '#fbcfa8',
  S: '#dfa07a',
  T: '#d2936c',
  R: '#f2a58c',
  w: '#fdfcf6',
  W: '#d3d5e2',
  G: '#ffbe5c',
  J: '#f59b34',
  j: '#cc6d20',
  D: '#a85218',
  n: '#b67f48',
  b: '#8c5a30',
  B: '#643f20',
  q: '#5b6fa8',
  p: '#43558a',
  P: '#2f3d68',
  K: '#7a5234',
  k: '#50341f',
};

export const PLAYER_WIDTH = 16;
export const PLAYER_HEIGHT = 24;

export type Rows = readonly string[];
/** One pixel painted over a finished frame (rows from the head's top). */
export type OverlayPixel = readonly [x: number, y: number, letter: string];

export const EMPTY_ROW = '................';
/** Head row of the upper eye pixels (`X`); blinking paints them as skin, leaving a closed-eye line. */
export const EYE_ROW = 10;

/** Front and back views share legs; steps lift the right foot (mirrored for the left). */
export const FRONT_LEGS = {
  stand: [
    '...oqpppppPPo...',
    '...oqppooppPo...',
    '...opPPooPPPo...',
    '...oKkkooKkko...',
    '...oooo..oooo...',
  ],
  step: [
    '...oqpppppPPo...',
    '...oqppooppPo...',
    '...opPPooKkko...',
    '...oKkkoooooo...',
    '...oooo.........',
  ],
  // The knee comes up: the foot is two rows off the ground.
  stepHigh: [
    '...oqpppppPPo...',
    '...oqppooKkko...',
    '...opPPoooooo...',
    '...oKkko........',
    '...oooo.........',
  ],
};

/** Side view, facing right, standing (walk and run legs are drawn by `sideLegs.ts`). */
export const SIDE_LEGS = {
  stand: [
    '...oppppppo.....',
    '....oppppo......',
    '....oPPPpo......',
    '....okkkkko.....',
    '....ooooooo.....',
  ],
};
