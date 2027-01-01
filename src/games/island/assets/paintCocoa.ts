// The cocoa stand by the rink (render/CocoaStand): a little table with a striped, scalloped cloth, a
// round copper pot of cocoa on it with marshmallows bobbing on top, a mug either side, and a card with a
// heart hung on the front. And the mug people hold.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { createPixelCanvas, hexToRgba, type PixelCanvas } from '@/shared/render/pixelCanvas';
import { stamp } from './paint';

export const COCOA_KEYS = {
  stand: 'cocoa_stand',
  mugRight: 'cocoa_mug_right',
  mugLeft: 'cocoa_mug_left',
  steam: ['cocoa_steam_0', 'cocoa_steam_1'],
} as const;
/** The pot's open top on the stand's sprite (px from its left and top): where the steam rises. */
export const COCOA_POT = { x: 11, y: 1 } as const;

const COLOURS = {
  o: hexToRgba('#5a3420'), // wood's rim
  h: hexToRgba('#9a6438'), // wood
  H: hexToRgba('#cc9458'), // wood, lit
  n: hexToRgba('#6a3218'), // copper's rim
  p: hexToRgba('#d07c40'), // copper
  P: hexToRgba('#f4b070'), // copper, lit
  Q: hexToRgba('#ffe0b0'), // ...its shine
  d: hexToRgba('#9c5028'), // copper, shaded
  c: hexToRgba('#6b3f26'), // cocoa
  C: hexToRgba('#96603c'), // cocoa, lit
  w: hexToRgba('#fffaf0'), // cloth, marshmallows, the card
  W: hexToRgba('#dccfb8'), // ...shaded
  q: hexToRgba('#a8907c'), // ...its rim
  r: hexToRgba('#dc4c44'), // red stripes and mugs
  R: hexToRgba('#f88a74'), // ...lit
  D: hexToRgba('#a02e34'), // ...shaded
  m: hexToRgba('#6e1e28'), // ...their rim
  s: hexToRgba('#93a5bd'), // steam, shaded
} as const;

// prettier-ignore
const STAND = [
  '.......nnnnnnnn.......',
  '.....nnCwwcCwwcnn.....',
  '.....nPPpppppppdn.....',
  '...nnnnnnnnnnnnnnnn...',
  '...n.nPQPpppppdn..n...',
  '...nnnPQPppppppdnnn...',
  '....nPPQPppppppddn....',
  '.cCcnPPPpppppppddncCc.',
  'mRrrDnPPppppppddnmRrrD',
  'mRrrDnndpppppddnnmRrrD',
  '.mDD..nnnnnnnnnn..mDD.',
  'oHHHHHHHHHHHHHHHHHHHHo',
  'ohhhhhhhhhhhhhhhhhhhho',
  'mRrwwwrrwwwrrwwwrrwwWq',
  'mRrwwwrrwwwrrwwwrrwwWq',
  'mrrwwWrrwwWrrwwWrDwwWq',
  'mDDWWWDDWWWDDWWWDDWWWq',
  '.mDqqqmDqqqmDqqqmDqqq.',
  '.oHo.qwwwwwwwwWq..oHo.',
  '.oho.qwRrwrrwwWq..oho.',
  '.oho.qwrrrrrwwWq..oho.',
  '.oho.qwwrrrwwwWq..oho.',
  '.oho.qwwwrwwwWWq..oho.',
  '.ooo..qqqqqqqqq...ooo.',
];
// prettier-ignore
const MUG = [
  'mwCm..',
  'mRrrmm',
  'mRrr.m',
  'mRrrmm',
  'mrrD..',
  '.mm...',
];
// prettier-ignore
/** Curls of steam, greyer than the bread's: they show against the snow. */
const STEAM = [
  ['..s.', '.sw.', 'sw..', '.sw.', '..s.', '.s..'],
  ['.s..', '.ws.', '..ws', '.ws.', '.s..', '..s.'],
];

function paint(rows: readonly string[]): PixelCanvas {
  const canvas = createPixelCanvas(rows[0]?.length ?? 0, rows.length);
  stamp(canvas, 0, 0, rows, COLOURS);
  return canvas;
}

export function paintCocoaSprites(): SpriteSource[] {
  // (The handle is on their side: away from whatever they face.)
  const handleLeft = MUG.map((row) => [...row].reverse().join(''));
  return [
    { key: COCOA_KEYS.stand, frames: [paint(STAND)] },
    { key: COCOA_KEYS.mugRight, frames: [paint(handleLeft)] },
    { key: COCOA_KEYS.mugLeft, frames: [paint(MUG)] },
    ...COCOA_KEYS.steam.map((key, i) => ({ key, frames: [paint(STEAM[i] ?? [])] })),
  ];
}
