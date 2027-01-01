// Small night and after-rain visitors: an owl on a branch (front view; blinking, head turned;
// its eyes drawn again on their own so they can catch the lamplight) and frogs by the lake
// (sitting, croaking with the throat puffed out, mid-hop). And a little shore crab on the beach,
// seen from above (it only ever walks sideways, so one view does): legs one way, then the other.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { paintLetters } from './paintLetters';

export const CRITTER_KEYS = {
  owl: 'owl',
  owlEyes: 'owl_eyes',
  owlFlying: 'owl_fly',
  owlFlyingEyes: 'owl_fly_eyes',
  frog: 'frog',
  crab: 'crab',
} as const;
/** The owl's frames: looking ahead, blinking, head turned. */
export const OWL_FRAMES = { look: 0, blink: 1, turn: 2 } as const;
/** On the wing: gliding, wings up, wings down. */
export const OWL_FLYING_FRAMES = { glide: 0, up: 1, down: 2 } as const;
/** The frog's frames: sitting, croaking, hopping. */
export const FROG_FRAMES = { sit: 0, croak: 1, hop: 2 } as const;
/**
 * The crab's frames: legs out, legs tucked (swapped as it scuttles), claws up (stopped), and
 * digging in: half under the sand, then only its eyes and a little mound.
 */
export const CRAB_FRAMES = { step: 0, stride: 1, claws: 2, half: 3, eyes: 4 } as const;

const COLOURS: Readonly<Record<string, string>> = {
  b: '#946f4a',
  B: '#6a4e36',
  l: '#c2a076',
  W: '#e8d8b8',
  y: '#ffd84a',
  k: '#2a1e16',
  n: '#d8a040',
  g: '#5aa84c',
  h: '#8ccc68',
  G: '#3e7a38',
  L: '#b8d870',
  p: '#e8f0c8',
  w: '#f8f8f0',
  r: '#e0603a',
  R: '#a8382a',
  s: '#f49a6a',
  // The sand a crab throws up as it digs.
  t: '#f8e6bc',
  T: '#c89c66',
};

function fromRows(rows: readonly string[], keep?: (letter: string) => boolean): PixelCanvas {
  const shown = keep ? rows.map((row) => [...row].map((l) => (keep(l) ? l : '.')).join('')) : rows;
  return paintLetters(shown, rows[0]?.length ?? 0, (letter) => {
    const hex = COLOURS[letter];
    return hex ? hexToRgba(hex) : null;
  });
}

// prettier-ignore
const OWL = {
  look: ['.o.....o.', 'obo...oBo', 'obbbbbbBo', 'obWWbWWBo', 'oWyWbWyWo', 'obWWnWWBo', 'oblblblBo', 'olblblbBo', '.obbbBBo.', '..k...k..'],
  blink: ['.o.....o.', 'obo...oBo', 'obbbbbbBo', 'obWWbWWBo', 'oWkWbWkWo', 'obWWnWWBo', 'oblblblBo', 'olblblbBo', '.obbbBBo.', '..k...k..'],
  turn: ['.o.....o.', 'obo...oBo', 'obbbbbbBo', 'oblbWWbBo', 'obbWyWWBo', 'obbbWWnBo', 'oblblblBo', 'olblblbBo', '.obbbBBo.', '..k...k..'],
};
const OWL_BEATS = ['glide', 'up', 'down'] as const;
/** One wing in each beat (the left one: the other is its mirror), from the row of its first line down. */
const OWL_WINGS = {
  glide: {
    top: 2,
    rows: ['..ooooo', 'oobbbbb', 'oblblbb', 'oBlbBlb', '.oBoBob', '..o.o.o'],
  },
  up: {
    top: 0,
    rows: ['.oo....', 'obBo...', 'oblbo..', 'oblbbo.', '.oblbbb', '..oblbb', '...oBBb', '....ooo'],
  },
  down: {
    top: 3,
    rows: ['...oooo', '..obbbb', '.oblblb', 'oblblbB', 'oblbBo.', 'obBBo..', '.ooo...'],
  },
} as const;
/** It flies towards you, as it sits: the same round face between its spread wings, its feet tucked up. */
function owlFlying(wings: keyof typeof OWL_WINGS): string[] {
  const { top, rows } = OWL_WINGS[wings];
  const body = OWL.look.slice(0, -1);
  return body.concat('.'.repeat(9)).map((middle, y) => {
    const wing = rows[y - top] ?? '.'.repeat(7);
    return wing + middle + [...wing].reverse().join('');
  });
}
// prettier-ignore
const FROG = {
  sit: ['..oo..oo..', '.okwoowko.', '.ohhgggGo.', 'ohgLLLLgGo', 'ogLLLLLLGo', '.ogggggGo.', 'oGgo..ogGo', '.oo....oo.'],
  croak: ['..oo..oo..', '.okwoowko.', '.ohhgggGo.', 'ohgLLLLgGo', 'ogLppppLGo', '.ogppppGo.', 'oGgo..ogGo', '.oo....oo.'],
  hop: ['..oo..oo..', '.okwoowko.', '.ohhgggGo.', 'ohgLLLLgGo', 'ogLLLLLLGo', '.ogggggGo.', 'oGo....oGo', 'oo......oo'],
};

// prettier-ignore
const CRAB = {
  step: ['.o.....o.', 'oRo...oRo', '.oosrroo.', 'osrkrkrso', 'oRrrsrrRo', 'o.oRRRo.o', '.o.....o.'],
  stride: ['.o.....o.', 'oRo...oRo', '.oorrroo.', '.srkrkrs.', 'oRrrsrrRo', '.ooRRRoo.', 'o.......o'],
  claws: ['oRo...oRo', 'oRo...oRo', '.oorrroo.', 'osrkrkrso', 'oRrrsrrRo', 'o.oRRRo.o', '.o.....o.'],
  half: ['.........', '.o.....o.', 'oRorrroRo', 'osrkrkrso', 'tTrrsrrTt', '.tTTTTTt.', '...ttt...'],
  eyes: ['.........', '.........', '.........', '...k.k...', '..trtrt..', '.tTtTtTt.', '..tTTTt..'],
};

export function paintCritterSprites(): SpriteSource[] {
  return [
    {
      key: CRITTER_KEYS.owl,
      frames: [fromRows(OWL.look), fromRows(OWL.blink), fromRows(OWL.turn)],
    },
    // Just the eyes (looking ahead, then turned), lit by themselves at night.
    {
      key: CRITTER_KEYS.owlEyes,
      frames: [
        fromRows(OWL.look, (l) => l === 'y'),
        fromRows(OWL.blink, (l) => l === 'y'),
        fromRows(OWL.turn, (l) => l === 'y'),
      ],
    },
    {
      key: CRITTER_KEYS.owlFlying,
      frames: OWL_BEATS.map((wings) => fromRows(owlFlying(wings))),
    },
    {
      key: CRITTER_KEYS.owlFlyingEyes,
      frames: OWL_BEATS.map((wings) => fromRows(owlFlying(wings), (l) => l === 'y')),
    },
    {
      key: CRITTER_KEYS.crab,
      frames: [
        fromRows(CRAB.step),
        fromRows(CRAB.stride),
        fromRows(CRAB.claws),
        fromRows(CRAB.half),
        fromRows(CRAB.eyes),
      ],
    },
    {
      key: CRITTER_KEYS.frog,
      frames: [fromRows(FROG.sit), fromRows(FROG.croak), fromRows(FROG.hop)],
    },
  ];
}
