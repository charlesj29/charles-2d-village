// The shy fox: soft shapes like the puppy, plump, with big dark-tipped ears, dark
// paws, a cream bib and a great brush of a tail with a cream tip. Three views, like the puppy: side
// (facing left; mirrored for right), front (coming towards you) and back (going away), each with the
// same frames: standing, four trot steps, two for a full run (stretched out, gathered up; the first
// is a leap too), sitting (and a flick of the tail) and nose to the ground. Its eyes catch the light
// at night, so they have pictures of their own, drawn over the fox undarkened (like the owl's).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type PixelCanvas, type Rgba } from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softCanvas, softGrid, type SoftGrid } from './softShapes';

export const FOX_FRAMES = {
  stand: 0,
  trot: [1, 2, 3, 4],
  run: [5, 6],
  sit: [7, 8],
  sniff: 9,
} as const;
export const FOX_FRAME_COUNT = 10;
export const FOX_VIEWS = ['side', 'front', 'back'] as const;
export type FoxView = (typeof FOX_VIEWS)[number];
export const foxKey = (view: FoxView): string => `fox_${view}`;
/** Its eyes, where they show (going away, they don't). */
export const FOX_EYE_VIEWS = ['side', 'front'] as const;
export const foxEyesKey = (view: (typeof FOX_EYE_VIEWS)[number]): string => `fox_${view}_eyes`;

const FOX_W = 25;
const FOX_H = 16;
const MID = 12;
/** No higher, or the tips of its ears would be cut off. */
const HEAD_TOP = 5.4;
/** The paws' row. */
const GROUND = 14;

const isSit = (frame: number): boolean =>
  frame === FOX_FRAMES.sit[0] || frame === FOX_FRAMES.sit[1];

/** How the near front, far front, near back and far back paws reach (px, - is forward) per trot step. */
const TROT: readonly (readonly [number, number, number, number])[] = [
  [-2.4, 1.6, 1.8, -2],
  [-0.6, 0.2, 0.6, -0.4],
  [1.6, -2.4, -2, 1.8],
  [0.2, -0.6, -0.4, 0.6],
];

/** A slim leg: coat all the way down to a small dark paw. */
function leg(
  g: SoftGrid,
  x: number,
  top: number,
  foot: number,
  bottom: number,
  coat: string,
): void {
  capsule(g, x, top, foot, bottom - 1, 0.7, coat);
  put(g, foot, bottom, 'k');
  put(g, foot - 0.6, bottom, 'k');
}

/** The brush: thin where it starts, full in the middle, cream at the tip. */
function brush(g: SoftGrid, points: readonly (readonly [number, number])[]): void {
  const [root, middle, tip] = points;
  if (!root || !middle || !tip) return;
  capsule(g, root[0], root[1], middle[0], middle[1], 1.2, 's');
  capsule(g, middle[0], middle[1], (middle[0] + tip[0]) / 2, (middle[1] + tip[1]) / 2, 2.2, 'w');
  ellipse(g, tip[0], tip[1], 1.9, 1.7, 'b');
}

/** The head seen from the side, looking left: a pointed muzzle, cream below, a big ear. */
function sideHead(g: SoftGrid, x: number, y: number): void {
  capsule(g, x + 1.9, y - 1.6, x + 2.3, y - 3.4, 0.7, 'k'); // the far ear
  ellipse(g, x, y, 3.4, 2.8, 'w');
  capsule(g, x + 0.2, y - 1.4, x + 0.5, y - 3.6, 0.9, 'w');
  put(g, x + 0.5, y - 4.4, 'k'); // a dark tip
  capsule(g, x - 2, y + 0.9, x - 3.8, y + 1.2, 0.7, 'w');
  capsule(g, x - 3.4, y + 1.9, x - 0.4, y + 1.9, 0.5, 'b');
  put(g, x - 4.6, y + 0.9, 'n');
  put(g, x - 1.2, y - 0.2, 'e');
}

function side(frame: number): SoftGrid {
  const g = softGrid(FOX_W, FOX_H);
  if (isSit(frame)) {
    const flick = frame === FOX_FRAMES.sit[1];
    brush(g, [
      [15, 12.6],
      [18, 13],
      [21, flick ? 11 : 12.8],
    ]);
    ellipse(g, 13.4, 11, 3.8, 3.4, 'w', 's'); // the haunch
    capsule(g, 12.2, 10.6, 9.8, 7.8, 3, 'w');
    leg(g, 9, 9.4, 8.6, GROUND, 'w');
    capsule(g, 8.6, 8.2, 8.8, 10.4, 0.9, 'b'); // the bib
    sideHead(g, 8, 5.6);
    outline(g);
    return g;
  }
  const trot = FOX_FRAMES.trot.findIndex((f) => f === frame);
  const reach = TROT[trot] ?? [0, 0, 0, 0];
  const stretched = frame === FOX_FRAMES.run[0];
  const gathered = frame === FOX_FRAMES.run[1];
  const sniffing = frame === FOX_FRAMES.sniff;
  const bodyY = gathered ? 7.2 : 8;
  brush(
    g,
    stretched || gathered
      ? [
          [16, bodyY - 0.4],
          [19, bodyY - 0.6],
          [22, bodyY + 0.2],
        ]
      : [
          [16, 7.8],
          [18.6, 9],
          [21.6, trot % 2 === 1 ? 9.6 : 10.2],
        ],
  );
  if (stretched) {
    leg(g, 15.6, bodyY + 1, 19.4, 12.6, 's');
    leg(g, 8.6, bodyY + 1, 4.8, 12.2, 's');
    leg(g, 15, bodyY + 1, 18, 13, 'w');
    leg(g, 8, bodyY + 1, 3.6, 11.4, 'w');
  } else if (gathered) {
    leg(g, 14.8, bodyY + 1, 11.4, GROUND, 's');
    leg(g, 9, bodyY + 1, 12, GROUND - 0.6, 's');
    leg(g, 15.2, bodyY + 1, 12.8, GROUND, 'w');
    leg(g, 8.6, bodyY + 1, 10, GROUND - 0.4, 'w');
  } else {
    const lifted = (step: number): number => (trot % 2 === 1 && step > 0 ? GROUND - 1 : GROUND);
    leg(g, 10, 9.4, 10 + reach[1], lifted(reach[1]), 's');
    leg(g, 16.6, 9.4, 16.6 + reach[3], lifted(reach[3]), 's');
    leg(g, 7.4, 9.4, 7.4 + reach[0], lifted(reach[0]), 'w');
    leg(g, 14, 9.4, 14 + reach[2], lifted(reach[2]), 'w');
  }
  ellipse(g, 12, bodyY + 0.8, 5.8, 3.4, 'w', 's');
  // Tufts of fur along the shoulder and the haunch.
  put(g, 10.6, bodyY - 0.4, 's');
  put(g, 10, bodyY + 0.6, 's');
  put(g, 14.4, bodyY - 0.6, 's');
  put(g, 14, bodyY + 0.4, 's');
  ellipse(g, 7.8, bodyY + 1.4, 2.1, 2, 'b'); // the bib
  if (sniffing) {
    capsule(g, 8, 7.8, 6, 10, 1.5, 'w');
    sideHead(g, 5.4, 11);
  } else if (stretched) {
    capsule(g, 8, bodyY - 0.6, 5.8, bodyY - 1.4, 1.5, 'w');
    sideHead(g, 5.2, bodyY - 1.8);
  } else {
    capsule(g, 8.4, bodyY - 0.6, 6.8, bodyY - 2.4, 1.5, 'w');
    sideHead(g, 6, Math.max(HEAD_TOP, bodyY - 3.2));
  }
  outline(g);
  return g;
}

/** Two ears, wide apart, dark at the tips; `inside`: their pale insides show (towards you). */
function ears(g: SoftGrid, y: number, inside: boolean): void {
  for (const way of [-1, 1]) {
    capsule(g, MID + way * 2.2, y - 1.4, MID + way * 2.8, y - 3.6, 0.9, 'w');
    put(g, MID + way * 2.8, y - 4.2, 'k');
    put(g, MID + way * 3, y - 3.2, 'k');
    if (inside) put(g, MID + way * 2, y - 2.6, 'b');
  }
}

/** Which way the legs step in a front or back view: the one, the other, or neither. */
function stepOf(frame: number): number {
  if (frame === FOX_FRAMES.trot[0] || frame === FOX_FRAMES.run[0]) return 1;
  if (frame === FOX_FRAMES.trot[2] || frame === FOX_FRAMES.run[1]) return -1;
  return 0;
}

function twoLegs(g: SoftGrid, frame: number, spread: number, top: number): void {
  const step = stepOf(frame);
  for (const way of [-1, 1]) {
    const x = MID + way * spread;
    leg(g, x, top, x, way === step ? GROUND - 1.6 : GROUND, 'w');
  }
}

function front(frame: number): SoftGrid {
  const g = softGrid(FOX_W, FOX_H);
  const sitting = isSit(frame);
  const sniffing = frame === FOX_FRAMES.sniff;
  const flick = frame === FOX_FRAMES.sit[1];
  const step = stepOf(frame);
  // The brush shows to one side behind it (swinging a little as it goes; round its paws, sitting).
  brush(
    g,
    sitting
      ? [
          [MID + 2, 12.4],
          [MID + 4.4, 12.8],
          [MID + 6.4, flick ? 11 : 13],
        ]
      : [
          [MID + 1.4, 8.6],
          [MID + 3.8 + step * 0.5, 8.4],
          [MID + 5.6 + step * 0.6, 10.4],
        ],
  );
  ellipse(g, MID, sitting ? 10.6 : 9.6, sitting ? 4.6 : 4.4, sitting ? 3.8 : 3.4, 'w', 's');
  twoLegs(g, frame, 1.8, 11);
  ellipse(g, MID, 10, 2.2, 2.2, 'b'); // the bib
  const y = sniffing ? 9.4 : sitting ? 5.6 : 6.2;
  ears(g, y, true);
  ellipse(g, MID, y, 4.1, 2.8, 'w');
  ellipse(g, MID - 2.3, y + 1.2, 1.5, 1.1, 'b'); // cream cheeks either side of the muzzle
  ellipse(g, MID + 2.3, y + 1.2, 1.5, 1.1, 'b');
  capsule(g, MID, y + 0.6, MID, y + 2, 0.8, 'w');
  put(g, MID, y + 2.4, 'n');
  put(g, MID - 2, y - 0.2, 'e');
  put(g, MID + 2, y - 0.2, 'e');
  outline(g);
  return g;
}

function back(frame: number): SoftGrid {
  const g = softGrid(FOX_W, FOX_H);
  const sitting = isSit(frame);
  const sniffing = frame === FOX_FRAMES.sniff;
  const flick = frame === FOX_FRAMES.sit[1];
  const step = stepOf(frame);
  const y = sniffing ? 7.6 : sitting ? 5 : 5.6;
  ears(g, y, false);
  ellipse(g, MID, y, 3.9, 2.8, 'w');
  // Its back, ringed at the top so the head stands out beyond it.
  const bodyY = sitting ? 10.8 : 10;
  const wide = sitting ? 4.7 : 4.5;
  ellipse(g, MID, bodyY, wide, sitting ? 4 : 3.6, 'o');
  twoLegs(g, frame, 1.9, 11);
  ellipse(g, MID, bodyY + 0.3, wide, 3, 'w');
  // The brush hangs down over its hind legs, darker, swinging from side to side.
  const swing = sitting ? (flick ? 4.8 : 3.8) : step * 1.2;
  const tip = sitting ? 13 : 13.2;
  capsule(g, MID, 8.8, MID + swing * 0.5, 10.6, 1.1, 's');
  ellipse(g, MID + swing * 0.7, 11, 1.8, 2.2, 's');
  ellipse(g, MID + swing, tip, 1.6, 1.3, 'b');
  outline(g);
  return g;
}

const FOX_COLOURS: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#ee8a44'),
  s: hexToRgba('#c8602c'),
  b: hexToRgba('#fff0dc'),
  k: hexToRgba('#4c2c26'),
  e: hexToRgba('#26140f'),
  n: hexToRgba('#26140f'),
};
/** The eyes alone, catching the light. */
const EYE_COLOURS: Readonly<Record<string, Rgba>> = { e: hexToRgba('#ffe68a') };

const DRAW: Readonly<Record<FoxView, (frame: number) => SoftGrid>> = { side, front, back };

const strip = (view: FoxView, paint: (g: SoftGrid) => PixelCanvas): SpriteSource['frames'] =>
  Array.from({ length: FOX_FRAME_COUNT }, (_, frame) => paint(DRAW[view](frame)));

export function paintFoxSprites(): SpriteSource[] {
  return [
    ...FOX_VIEWS.map((view) => ({
      key: foxKey(view),
      frames: strip(view, (g) => paintCreature(g, FOX_COLOURS)),
    })),
    ...FOX_EYE_VIEWS.map((view) => ({
      key: foxEyesKey(view),
      frames: strip(view, (g) => softCanvas(g, EYE_COLOURS)),
    })),
  ];
}
