// The shy deer that comes to the edge of the woods: soft shapes like the other animals, but slim as a deer is, on
// long legs, with a pale belly and tail, a scatter of spots on its back and small antlers. Three views, like the
// fox: side (facing left; mirrored for right), front and back, each with the same frames: standing, four steps,
// two for a bounding run (stretched out, gathered up; the first is a leap too), head up with an ear
// flicking, and two for grazing.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { eye, paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

export const DEER_FRAMES = {
  stand: 0,
  walk: [1, 2, 3, 4],
  run: [5, 6],
  listen: 7,
  graze: [8, 9],
} as const;
export const DEER_FRAME_COUNT = 10;
export const DEER_VIEWS = ['side', 'front', 'back'] as const;
export type DeerView = (typeof DEER_VIEWS)[number];
export const deerKey = (view: DeerView): string => `deer_${view}`;

const DEER_W = 33;
const DEER_H = 32;
const MID = 16;
/** The hooves' row. */
const GROUND = 30;

/** How the near front, far front, near back and far back hooves reach (px, - is forward) per step. */
const WALK: readonly (readonly [number, number, number, number])[] = [
  [-3, 2, 2.4, -2.4],
  [-0.8, 0.4, 0.8, -0.4],
  [2, -3, -2.4, 2.4],
  [0.4, -0.8, -0.4, 0.8],
];

const isGraze = (frame: number): boolean =>
  frame === DEER_FRAMES.graze[0] || frame === DEER_FRAMES.graze[1];

/** A long slim leg, bending a little at the knee (`bend` px), down to a small dark hoof. */
function leg(
  g: SoftGrid,
  x: number,
  top: number,
  foot: number,
  bottom: number,
  coat: string,
  bend = 0.3,
): void {
  const knee = (top + bottom) / 2;
  capsule(g, x, top, (x + foot) / 2 + bend, knee, 0.7, coat);
  capsule(g, (x + foot) / 2 + bend, knee, foot, bottom - 1, 0.45, coat);
  put(g, foot, bottom, 'k');
}

/** Small antlers: one beam with a tine, leaning back. */
function antler(g: SoftGrid, x: number, y: number, way: number): void {
  capsule(g, x, y, x + way * 2, y - 2.6, 0.5, 'a');
  capsule(g, x + way * 2, y - 2.6, x + way * 1.6, y - 5, 0.5, 'a');
  put(g, x + way * 3, y - 3.6, 'a');
  put(g, x, y - 3, 'a');
}

/** The head from the side, looking left, its nose `down` px lower than its brow. */
function sideHead(g: SoftGrid, x: number, y: number, down: number, earUp: boolean): void {
  antler(g, x + 0.6, y - 2, 1);
  capsule(g, x + 1.9, y - 1, x + 4.2, y - (earUp ? 2.8 : 1), 0.8, 's'); // the far ear
  ellipse(g, x, y, 2.9, 2.5, 'w');
  capsule(g, x - 1.2, y + 0.6, x - 3.4, y + 0.6 + down, 1.1, 'w');
  put(g, x - 3, y + 1.6 + down, 'b');
  put(g, x - 2, y + 1.6 + down, 'b');
  put(g, x - 4.4, y + 0.2 + down, 'n');
  put(g, x - 4.4, y + 1 + down, 'n');
  capsule(g, x + 1.6, y - 0.2, x + 3.6, y - (earUp ? 1.6 : 0) + 0.2, 0.7, 'w');
  eye((ex, ey, l) => put(g, ex, ey, l), Math.round(x - 1), Math.round(y - 1));
}

const SPOTS = [
  [12, -2],
  [15, -3],
  [18, -2],
  [21, -3],
  [16, -1],
  [20, -1],
] as const;

function side(frame: number): SoftGrid {
  const g = softGrid(DEER_W, DEER_H);
  const step = DEER_FRAMES.walk.findIndex((f) => f === frame);
  const reach = WALK[step] ?? [0, 0, 0, 0];
  const stretched = frame === DEER_FRAMES.run[0];
  const gathered = frame === DEER_FRAMES.run[1];
  const y = stretched ? 15.6 : gathered ? 16.2 : 17;
  // The far legs, behind.
  if (stretched) {
    leg(g, 12, y + 2, 5.4, 25.4, 's');
    leg(g, 22, y + 2, 28.6, 26.4, 's');
  } else if (gathered) {
    leg(g, 12.6, y + 2, 16.6, 28.4, 's');
    leg(g, 21.4, y + 2, 16, 29, 's');
  } else {
    const lifted = (by: number): number => (step % 2 === 1 && by > 0 ? GROUND - 1 : GROUND);
    leg(g, 13.6, y + 2, 13.6 + reach[1], lifted(reach[1]), 's');
    leg(g, 22.8, y + 2, 23.2 + reach[3], lifted(reach[3]), 's');
  }
  // The tail, white beneath, up like a flag when it runs.
  if (stretched || gathered) capsule(g, 24, y - 2, 26.4, y - 4.4, 1.2, 'b');
  else capsule(g, 24.4, y - 1.4, 25.4, y + 1, 1, 'b');
  ellipse(g, 20.6, y, 4.6, 4.2, 'w', 's');
  ellipse(g, 16.6, y, 7, 3.7, 'w', 's');
  ellipse(g, 12.6, y - 0.2, 3.7, 4, 'w');
  capsule(g, 14, y + 3, 19, y + 3, 0.7, 'b');
  if (stretched) {
    leg(g, 11, y + 2, 3.4, 23.4, 'w');
    leg(g, 22.6, y + 2, 30, 24.4, 'w');
  } else if (gathered) {
    leg(g, 11.6, y + 2, 13.6, 28.6, 'w');
    leg(g, 22, y + 2, 18.4, GROUND, 'w');
  } else {
    const lifted = (by: number): number => (step % 2 === 1 && by > 0 ? GROUND - 1 : GROUND);
    leg(g, 11, y + 2, 11 + reach[0], lifted(reach[0]), 'w');
    leg(g, 21.4, y + 2, 21 + reach[2], lifted(reach[2]), 'w');
  }
  for (const [x, dy] of SPOTS) put(g, x, Math.round(y) + dy, 'b');
  // Neck and head.
  if (isGraze(frame)) {
    const chew = frame === DEER_FRAMES.graze[1] ? 0.8 : 0;
    capsule(g, 11, y, 7.4, 23, 1.9, 'w');
    sideHead(g, 6.6, 25 - chew, 2.4, false);
  } else if (stretched) {
    capsule(g, 11.4, y - 1, 7.6, 10.4, 2, 'w');
    sideHead(g, 6.8, 9.4, 0.2, false);
  } else {
    const nod = step === 1 || step === 3 ? 0.6 : 0;
    capsule(g, 11.4, y - 1, 9, 11, 1.8, 'w');
    capsule(g, 9.2, y, 7.8, 12.2, 0.7, 'b'); // a pale throat
    sideHead(g, 8, 9 + nod, frame === DEER_FRAMES.listen ? 0 : 0.6, true);
    if (frame === DEER_FRAMES.listen) put(g, 11, 6, 'w');
  }
  outline(g);
  return g;
}

/** Ears wide to both sides and an antler over each; `inside`: their pale insides show. */
function crown(g: SoftGrid, y: number, inside: boolean, flick: boolean): void {
  for (const way of [-1, 1]) {
    antler(g, MID + way * 1.4, y - 2, way);
    const tip = flick && way > 0 ? 0.4 : 1.6;
    capsule(g, MID + way * 2.4, y - 0.8, MID + way * 4.6, y - tip, 0.8, 'w');
    if (inside) put(g, MID + way * 3.6, y - (tip + 0.6) / 2, 'b');
  }
}

/** Which way the legs step in a front or back view: the one, the other, or neither. */
function stepOf(frame: number): number {
  if (frame === DEER_FRAMES.walk[0] || frame === DEER_FRAMES.run[0]) return 1;
  if (frame === DEER_FRAMES.walk[2] || frame === DEER_FRAMES.run[1]) return -1;
  return 0;
}

function legsToYou(g: SoftGrid, frame: number, spread: number, top: number): void {
  const step = stepOf(frame);
  const bound = frame === DEER_FRAMES.run[0] || frame === DEER_FRAMES.run[1] ? 3 : 1.6;
  for (const way of [-1, 1]) {
    const x = MID + way * spread;
    leg(g, x, top, x, way === step ? GROUND - bound : GROUND, 'w', 0);
  }
}

function front(frame: number): SoftGrid {
  const g = softGrid(DEER_W, DEER_H);
  const grazing = isGraze(frame);
  const chew = frame === DEER_FRAMES.graze[1] ? 0.8 : 0;
  ellipse(g, MID, 17, 4.2, 4.4, 'w', 's');
  legsToYou(g, frame, 2.2, 19);
  ellipse(g, MID, 18.4, 2, 2.6, 'b'); // its chest
  const y = grazing ? 21.4 - chew : 9.6;
  capsule(g, MID, 15, MID, grazing ? 19 : 10.6, 1.9, 'w');
  if (!grazing) capsule(g, MID, 14, MID, 12.6, 0.7, 'b');
  // (Head down, it is ringed, so it stands out from its chest.)
  if (grazing) ellipse(g, MID, y, 3.9, 3.5, 'o');
  crown(g, y, true, frame === DEER_FRAMES.listen);
  ellipse(g, MID, y, 2.9, 2.5, 'w');
  capsule(g, MID, y + 1, MID, y + 2.6, 1.3, 'w');
  put(g, MID - 1, y + 3, 'b');
  put(g, MID + 1, y + 3, 'b');
  put(g, MID, y + 3, 'n');
  for (const way of [-1, 1])
    eye((ex, ey, l) => put(g, ex, ey, l), MID + way * 2, Math.round(y - 1));
  outline(g);
  return g;
}

function back(frame: number): SoftGrid {
  const g = softGrid(DEER_W, DEER_H);
  const grazing = isGraze(frame);
  const running = frame === DEER_FRAMES.run[0] || frame === DEER_FRAMES.run[1];
  if (!grazing) {
    capsule(g, MID, 14, MID, 10.6, 1.9, 's');
    crown(g, 9.6, false, frame === DEER_FRAMES.listen);
    ellipse(g, MID, 9.6, 2.9, 2.6, 'w');
  } else {
    crown(g, 14.4, false, false);
  }
  // Ringed at the top, so its back stands out before the neck.
  ellipse(g, MID, 17, 4.4, 4.5, 'o');
  legsToYou(g, frame, 2.3, 19);
  ellipse(g, MID, 17.4, 4.4, 4.2, 'w', 's');
  put(g, MID - 2, 15, 'b');
  put(g, MID + 2, 16, 'b');
  if (running) capsule(g, MID, 16.6, MID + stepOf(frame) * 0.6, 13.6, 1.2, 'b');
  else capsule(g, MID, 16, MID + stepOf(frame) * 0.5, 18.4, 1.1, 'b');
  outline(g);
  return g;
}

const COLOURS: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#c98a55'),
  s: hexToRgba('#a66a3e'),
  b: hexToRgba('#fbeed8'),
  k: hexToRgba('#4c342c'),
  a: hexToRgba('#d9bd92'),
  e: hexToRgba('#2b1a16'),
  i: hexToRgba('#6a4030'),
  n: hexToRgba('#3a2420'),
};
const DRAW: Readonly<Record<DeerView, (frame: number) => SoftGrid>> = { side, front, back };

export function paintDeerSprites(): SpriteSource[] {
  return DEER_VIEWS.map((view) => ({
    key: deerKey(view),
    frames: Array.from({ length: DEER_FRAME_COUNT }, (_, frame) =>
      paintCreature(DRAW[view](frame), COLOURS),
    ),
  }));
}
