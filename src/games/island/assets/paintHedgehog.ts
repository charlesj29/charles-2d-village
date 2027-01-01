// The hedgehog that potters about the woods after dark: a round back of pale-tipped spines, a soft face with a
// pointed nose and short feet. Three views (side facing left), each with the same frames: standing, four shuffling
// steps, nose to the ground, and rolled up (and a peep out to see whether you have gone).
import type { SpriteSource } from '@/shared/render/atlasLayout';
import { hexToRgba, type Rgba } from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

export const HEDGEHOG_FRAMES = {
  stand: 0,
  walk: [1, 2, 3, 4],
  sniff: 5,
  ball: 6,
  peep: 7,
} as const;
export const HEDGEHOG_FRAME_COUNT = 8;
export const HEDGEHOG_VIEWS = ['side', 'front', 'back'] as const;
export type HedgehogView = (typeof HEDGEHOG_VIEWS)[number];
export const hedgehogKey = (view: HedgehogView): string => `hedgehog_${view}`;

const W = 17;
const H = 13;
const MID = 8;
const GROUND = 11;

/** Spines all over a rounded back: dark, with pale tips in staggered rows. */
function spines(g: SoftGrid): void {
  g.cells.forEach((row, y) =>
    row.forEach((letter, x) => {
      if (letter === 'q' && y % 2 === 1 && (x + y) % 4 === (y % 4 === 1 ? 0 : 2)) put(g, x, y, 'p');
      else if (letter === 'q' && y % 2 === 0 && (x + y) % 4 === 1) put(g, x, y, 'd');
    }),
  );
}

/** Rolled up: a ball of spines; peeping, the tip of its nose and an eye show. */
function ball(peep: boolean): SoftGrid {
  const g = softGrid(W, H);
  ellipse(g, MID, 6.9, 5, 4.4, 'q');
  spines(g);
  if (peep) {
    ellipse(g, MID - 3.4, 8.6, 1.9, 1.5, 'b');
    put(g, MID - 5, 9, 'n');
    put(g, MID - 3, 8, 'e');
  }
  outline(g);
  return g;
}

const stepOf = (frame: number): number => HEDGEHOG_FRAMES.walk.findIndex((f) => f === frame);

function side(frame: number): SoftGrid {
  if (frame === HEDGEHOG_FRAMES.ball || frame === HEDGEHOG_FRAMES.peep)
    return ball(frame === HEDGEHOG_FRAMES.peep);
  const g = softGrid(W, H);
  const step = stepOf(frame);
  const sway = step === 0 ? 1 : step === 2 ? -1 : 0;
  const nose = frame === HEDGEHOG_FRAMES.sniff ? 1.2 : 0;
  for (const [x, way] of [
    [6, 1],
    [8, -1],
    [11, 1],
    [13, -1],
  ] as const) {
    put(g, x + way * sway, GROUND, 'f');
  }
  ellipse(g, 9.8, 6.4, 5, 4.4, 'q');
  capsule(g, 6, 9.6, 13, 9.6, 1, 'b');
  ellipse(g, 4.8, 8 + nose * 0.5, 2.4, 2, 'b');
  capsule(g, 3.6, 8.6 + nose, 2.2, 8.8 + nose, 0.7, 'b');
  put(g, 1.4, 8.6 + nose, 'n');
  put(g, 4, 7.4 + nose * 0.5, 'e');
  put(g, 6, 7, 'f'); // its ear
  spines(g);
  outline(g);
  return g;
}

function front(frame: number): SoftGrid {
  if (frame === HEDGEHOG_FRAMES.ball || frame === HEDGEHOG_FRAMES.peep)
    return ball(frame === HEDGEHOG_FRAMES.peep);
  const g = softGrid(W, H);
  const step = stepOf(frame);
  const nose = frame === HEDGEHOG_FRAMES.sniff ? 1 : 0;
  ellipse(g, MID, 6, 4.9, 4.4, 'q');
  spines(g);
  for (const way of [-1, 1]) {
    const up = (step === 0 && way < 0) || (step === 2 && way > 0);
    put(g, MID + way * 2, up ? GROUND - 1 : GROUND, 'f');
  }
  ellipse(g, MID, 8.2 + nose * 0.4, 3.2, 2.4, 'b');
  put(g, MID - 3, 6, 'f');
  put(g, MID + 3, 6, 'f');
  put(g, MID - 2, 7.6 + nose, 'e');
  put(g, MID + 2, 7.6 + nose, 'e');
  put(g, MID, 9 + nose, 'n');
  outline(g);
  return g;
}

function back(frame: number): SoftGrid {
  if (frame === HEDGEHOG_FRAMES.ball || frame === HEDGEHOG_FRAMES.peep)
    return ball(frame === HEDGEHOG_FRAMES.peep);
  const g = softGrid(W, H);
  const step = stepOf(frame);
  for (const way of [-1, 1]) {
    const up = (step === 0 && way < 0) || (step === 2 && way > 0);
    if (!up) put(g, MID + way * 2, GROUND, 'f');
  }
  ellipse(g, MID, 6.2, 4.9, 4.5, 'q');
  spines(g);
  outline(g);
  return g;
}

const COLOURS: Readonly<Record<string, Rgba>> = {
  q: hexToRgba('#8a6650'),
  p: hexToRgba('#d8b88e'),
  d: hexToRgba('#6c4c3e'),
  b: hexToRgba('#f0d6b0'),
  f: hexToRgba('#c48f6c'),
  e: hexToRgba('#2b1a16'),
  n: hexToRgba('#2b1a16'),
};
const DRAW: Readonly<Record<HedgehogView, (frame: number) => SoftGrid>> = { side, front, back };

export function paintHedgehogSprites(): SpriteSource[] {
  return HEDGEHOG_VIEWS.map((view) => ({
    key: hedgehogKey(view),
    frames: Array.from({ length: HEDGEHOG_FRAME_COUNT }, (_, frame) =>
      paintCreature(DRAW[view](frame), COLOURS, 'enp'),
    ),
  }));
}
