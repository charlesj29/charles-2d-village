// The cocoa stand by the rink (render/CocoaStand): a little table with a striped cloth, a big copper
// pot of cocoa on it between two mugs, and a card hung on the front. And the mug people hold.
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
  o: hexToRgba('#4a2e1c'), // outline
  h: hexToRgba('#8a5a34'), // wood
  H: hexToRgba('#b98350'), // wood, lit
  p: hexToRgba('#c8743a'), // copper
  P: hexToRgba('#eda765'), // copper, lit
  d: hexToRgba('#96502a'), // copper, shaded
  c: hexToRgba('#6b3f26'), // cocoa
  C: hexToRgba('#8d5836'), // cocoa, lit
  w: hexToRgba('#fff6e6'), // cloth, marshmallows, the card
  W: hexToRgba('#dccfb8'), // ...shaded
  r: hexToRgba('#d2463c'), // red stripes and mugs
  R: hexToRgba('#f07a66'), // ...lit
  s: hexToRgba('#93a5bd'), // steam, shaded
} as const;

// prettier-ignore
const STAND = [
  '......oooooooooo......',
  '.....oCcwwcCCwwco.....',
  '.....oooooooooooo.....',
  '...oooPPpppppppdooo...',
  '...o.oPPpppppppdo.o...',
  '...oooPPpppppppdooo...',
  '.oooooPPpppppppdooooo.',
  'orRrooPPpppppppdoorRro',
  'orRrooodppppppdoooRrro',
  'orrro.oddddddddo.orrro',
  'oooooooooooooooooooooo',
  'oHHHHHHHHHHHHHHHHHHHHo',
  'oooooooooooooooooooooo',
  'oRRwwrrwwrrwwrrwwrrwWo',
  'oRRwwrrwwrrwwrrwwrrwWo',
  'orrwwrrwwrrwwrrwwrrWWo',
  '.oooWooooooooooooWooo.',
  '.oho..owwwwwwwwo..oho.',
  '.oho..owrrwrrwwo..oho.',
  '.oho..owrrrrrwwo..oho.',
  '.oho..owwrrrwwwo..oho.',
  '.oho..owwwrwwwWo..oho.',
  '.oho..oooooooooo..oho.',
  '.ooo..............ooo.',
];
// prettier-ignore
const MUG = [
  'occo..',
  'oRrorr',
  'oRro.r',
  'oRrorr',
  'orro..',
  '.oo...',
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
