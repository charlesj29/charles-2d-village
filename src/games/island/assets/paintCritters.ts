// Small night and after-rain visitors: an owl on a branch (front view; blinking, head turned;
// its eyes drawn again on their own so they can catch the lamplight) and frogs by the lake
// (sitting, croaking with the throat puffed out, mid-hop). And a little shore crab on the beach,
// seen from above (it only ever walks sideways, so one view does): legs one way, then the other.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  hexToRgba,
  setPixel,
  type PixelCanvas,
} from '@/shared/render/pixelCanvas';

export const CRITTER_KEYS = {
  owl: 'owl',
  owlEyes: 'owl_eyes',
  frog: 'frog',
  crab: 'crab',
} as const;
/** The owl's frames: looking ahead, blinking, head turned. */
export const OWL_FRAMES = { look: 0, blink: 1, turn: 2 } as const;
/** The frog's frames: sitting, croaking, hopping. */
export const FROG_FRAMES = { sit: 0, croak: 1, hop: 2 } as const;
/** The crab's frames: legs out, legs tucked (swapped as it scuttles), claws up (stopped). */
export const CRAB_FRAMES = { step: 0, stride: 1, claws: 2 } as const;

const COLOURS: Readonly<Record<string, string>> = {
  o: '#3a2416',
  b: '#8a6a48',
  B: '#5c4430',
  W: '#e8d8b8',
  y: '#ffd84a',
  k: '#2a1e16',
  n: '#d8a040',
  c: '#b89a70',
  g: '#5aa04a',
  G: '#3e7a38',
  L: '#b8d870',
  p: '#e8f0c8',
  w: '#f8f8f0',
  r: '#e0603a',
  R: '#a8382a',
  s: '#f49a6a',
  x: '#5a1e16',
};

function fromRows(rows: readonly string[], keep?: (letter: string) => boolean): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      const hex = COLOURS[letter];
      if (hex && (!keep || keep(letter))) setPixel(canvas, x, y, hexToRgba(hex));
    });
  });
  return canvas;
}

// prettier-ignore
const OWL = {
  look: ['.o.....o.', 'obo...obo', 'obbbbbbbo', 'obWWbWWbo', 'oWyWbWyWo', 'obWWnWWbo', 'obbcbcbbo', 'obcbcbcbo', '.obbbbbo.', '..k...k..'],
  blink: ['.o.....o.', 'obo...obo', 'obbbbbbbo', 'obWWbWWbo', 'oWkWbWkWo', 'obWWnWWbo', 'obbcbcbbo', 'obcbcbcbo', '.obbbbbo.', '..k...k..'],
  turn: ['.o.....o.', 'obo...obo', 'obbbbbbbo', 'obbbWWbbo', 'obbWyWWbo', 'obbbWWnbo', 'obbcbcbbo', 'obcbcbcbo', '.obbbbbo.', '..k...k..'],
};
// prettier-ignore
const FROG = {
  sit: ['..oo..oo..', '.owkoowko.', '.oggggggo.', 'oggLLLLggo', 'ogLLLLLLgo', '.oggggggo.', 'oGgo..ogGo', '.oo....oo.'],
  croak: ['..oo..oo..', '.owkoowko.', '.oggggggo.', 'oggLLLLggo', 'ogLppppLgo', '.ogppppgo.', 'oGgo..ogGo', '.oo....oo.'],
  hop: ['..oo..oo..', '.owkoowko.', '.oggggggo.', 'oggLLLLggo', 'ogLLLLLLgo', '.oggggggo.', 'oGo....oGo', 'oo......oo'],
};

// prettier-ignore
const CRAB = {
  step: ['.x.....x.', 'xRx...xRx', '.xxrrrxx.', 'xsrkrkrsx', 'xRrrsrrRx', 'x.xRRRx.x', '.x.....x.'],
  stride: ['.x.....x.', 'xRx...xRx', '.xxrrrxx.', '.srkrkrs.', 'xRrrsrrRx', '.xxRRRxx.', 'x.......x'],
  claws: ['xRx...xRx', 'xRx...xRx', '.xxrrrxx.', 'xsrkrkrsx', 'xRrrsrrRx', 'x.xRRRx.x', '.x.....x.'],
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
      key: CRITTER_KEYS.crab,
      frames: [fromRows(CRAB.step), fromRows(CRAB.stride), fromRows(CRAB.claws)],
    },
    {
      key: CRITTER_KEYS.frog,
      frames: [fromRows(FROG.sit), fromRows(FROG.croak), fromRows(FROG.hop)],
    },
  ];
}
