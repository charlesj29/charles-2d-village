// The red squirrels in the woods: light and quick, with tufted ears, a cream front and a tail as big as the rest of
// them, curled up behind. Three views (side facing left) with the same frames: on all fours, two for a dash
// (stretched out, gathered up), each of those with a nut in its mouth too, sitting up, nibbling a nut, and digging.
// On a trunk it is seen from behind, going up or coming down head first; as it climbs into the
// leaves (or out of them) it is cut off row by row at the top, so the crown seems to hide it.
import type { SpriteSource } from '@/shared/render/atlasLayout';
import {
  createPixelCanvas,
  getPixel,
  hexToRgba,
  isOpaqueAt,
  setPixel,
  type PixelCanvas,
  type Rgba,
} from '@/shared/render/pixelCanvas';
import { paintCreature } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

export const SQUIRREL_FRAMES = {
  stand: 0,
  run: [1, 2],
  standNut: 3,
  runNut: [4, 5],
  sit: 6,
  nibble: [7, 8],
  dig: [9, 10],
} as const;
export const SQUIRREL_FRAME_COUNT = 11;
export const SQUIRREL_VIEWS = ['side', 'front', 'back'] as const;
export type SquirrelView = (typeof SQUIRREL_VIEWS)[number];
export const squirrelKey = (view: SquirrelView): string => `squirrel_${view}`;
export const SQUIRREL_CLIMB_KEY = 'squirrel_climb';

const W = 21;
const H = 17;
const MID = 10;
const GROUND = 15;
const CLIMB_W = 11;
/** As tall as it is on the trunk: once this many rows are hidden, it is gone. */
export const SQUIRREL_CLIMB_H = 18;

/** The climbing frame: which way, which paws, and how many rows are in among the leaves already. */
export function climbFrame(down: boolean, beat: number, hidden: number): number {
  const rows = Math.min(SQUIRREL_CLIMB_H, Math.max(0, Math.round(hidden)));
  return ((down ? 2 : 0) + (beat % 2)) * (SQUIRREL_CLIMB_H + 1) + rows;
}
export const SQUIRREL_CLIMB_FRAMES = 4 * (SQUIRREL_CLIMB_H + 1);

const hasNut = (frame: number): boolean => frame >= 3 && frame <= 5;
const sitsUp = (frame: number): boolean => frame >= 6 && frame <= 8;

/** The great tail: from its root up behind and curling over at the tip. */
function tail(g: SoftGrid, points: readonly (readonly [number, number, number])[]): void {
  points.forEach(([x, y, r], i) => {
    const next = points[i + 1];
    if (next) capsule(g, x, y, next[0], next[1], (r + next[2]) / 2, i === 0 ? 's' : 't');
  });
  // A paler streak up the middle of it.
  points.slice(1).forEach(([x, y], i) => {
    const next = points[i + 2];
    if (next) capsule(g, x, y, next[0], next[1], 0.5, 'l');
  });
}

/** A dark edge under what is drawn next, only where there is fur already (never outside the animal). */
function edge(g: SoftGrid, ...stroke: readonly [number, number, number, number, number]): void {
  const ring = softGrid(g.width, g.height);
  capsule(ring, ...stroke, 'd');
  ring.cells.forEach((row, y) =>
    row.forEach((letter, x) => {
      if (letter === 'd' && g.cells[y]?.[x] !== '.') put(g, x, y, 'd');
    }),
  );
}

/** An acorn: pale, in a dark little cap. */
function acorn(g: SoftGrid, x: number, y: number): void {
  ellipse(g, x, y, 1.1, 1.2, 'u');
  for (const dx of [-1, 0, 1]) put(g, x + dx, y - 1, 'h');
}

function head(g: SoftGrid, x: number, y: number, nut: boolean): void {
  put(g, x + 1.6, y - 3, 't');
  capsule(g, x + 1, y - 1.6, x + 1.4, y - 2.4, 0.6, 'w');
  ellipse(g, x, y, 2.5, 2.2, 'w');
  put(g, x - 2.4, y + 0.4, 'w');
  put(g, x - 1, y + 1.6, 'b');
  put(g, x - 2, y + 1.4, 'b');
  put(g, x - 3, y + 0.4, 'n');
  put(g, x - 1, y - 0.2, 'e');
  if (nut) acorn(g, x - 3, y + 2.4);
}

function side(frame: number): SoftGrid {
  const g = softGrid(W, H);
  const nut = hasNut(frame);
  if (sitsUp(frame)) {
    tail(g, [
      [12.4, 13.4, 1.2],
      [15.6, 12.4, 1.8],
      [16.2, 8, 2.1],
      [14.6, 4.8, 1.8],
      [17, 3.4, 1],
    ]);
    ellipse(g, 11, 12.2, 3, 2.7, 'w', 's');
    capsule(g, 10.4, 11.6, 9.2, 8.6, 2, 'w');
    capsule(g, 8.2, 11.8, 8, 9.2, 0.8, 'b');
    capsule(g, 8, GROUND, 11, GROUND, 0.5, 's');
    const nibbling = frame !== SQUIRREL_FRAMES.sit;
    const bob = frame === SQUIRREL_FRAMES.nibble[1] ? 0.6 : 0;
    head(g, 8.4, 6 + bob, false);
    capsule(g, 8.8, 9.6, 6.8, nibbling ? 8.8 : 10, 0.6, 'w');
    if (nibbling) acorn(g, 5.4, 9.2 + bob);
    outline(g);
    return g;
  }
  const stretched = frame === SQUIRREL_FRAMES.run[0] || frame === SQUIRREL_FRAMES.runNut[0];
  const gathered = frame === SQUIRREL_FRAMES.run[1] || frame === SQUIRREL_FRAMES.runNut[1];
  const digging = frame === SQUIRREL_FRAMES.dig[0] || frame === SQUIRREL_FRAMES.dig[1];
  if (stretched) {
    tail(g, [
      [13, 10.4, 1],
      [16, 9.4, 1.8],
      [18.4, 8.6, 1.4],
    ]);
    capsule(g, 7, 12, 4.4, 14, 0.5, 's');
    capsule(g, 13, 12, 16, 14, 0.5, 's');
    ellipse(g, 10, 11, 4.2, 2.3, 'w', 's');
    head(g, 5.6, 8.6, nut);
  } else if (gathered) {
    tail(g, [
      [13, 11, 1],
      [15.8, 8.6, 1.8],
      [17.4, 5.6, 1.5],
    ]);
    ellipse(g, 10.6, 10.6, 3.4, 2.9, 'w', 's');
    capsule(g, 8.6, 13, 9.4, GROUND, 0.5, 's');
    capsule(g, 12, 13, 10.8, GROUND, 0.5, 's');
    head(g, 7, 8.4, nut);
  } else {
    tail(g, [
      [13.4, 12, 1.1],
      [16.2, 10.6, 1.8],
      [16.4, 6.4, 2],
      [15, 4, 1.4],
    ]);
    ellipse(g, 11, 11.4, 3.7, 2.7, 'w', 's');
    capsule(g, 12.4, 13.6, 11.6, GROUND, 0.7, 'w');
    const paw = frame === SQUIRREL_FRAMES.dig[1] ? 1.4 : 0;
    capsule(g, 8.4, 13, 7.6 - paw, GROUND, 0.6, 's');
    if (digging) head(g, 6.4, 11.4, false);
    else head(g, 7, 8.8, nut);
  }
  outline(g);
  return g;
}

function front(frame: number): SoftGrid {
  const g = softGrid(W, H);
  const up = sitsUp(frame);
  const step = frame === 1 || frame === 4 ? 1 : frame === 2 || frame === 5 ? -1 : 0;
  // The tail stands up behind it, curling to one side.
  tail(g, [
    [MID + 1, 12.6, 1],
    [MID + 3.6, 11, 1.4],
    [MID + 4.6, 7.4, 1.7],
    [MID + 4, 4.6, 1.4],
    [MID + 5.6, 3.4, 0.8],
  ]);
  ellipse(g, MID, up ? 11.8 : 12, up ? 3.2 : 3, up ? 3.2 : 2.6, 'w', 's');
  ellipse(g, MID, up ? 11.4 : 12.4, 1.6, up ? 2.6 : 1.6, 'b');
  for (const way of [-1, 1])
    put(g, MID + way * 2, way === step ? GROUND - 1 : GROUND, up ? 's' : 'w');
  const digging = frame === SQUIRREL_FRAMES.dig[0] || frame === SQUIRREL_FRAMES.dig[1];
  const y = up ? 6.4 : digging ? 11 : 8.8;
  for (const way of [-1, 1]) {
    capsule(g, MID + way * 1.7, y - 1.6, MID + way * 2, y - 2.6, 0.5, 'w');
    put(g, MID + way * 2.2, y - 3.4, 't');
  }
  ellipse(g, MID, y, 2.8, 2.3, 'w');
  put(g, MID - 1, y + 1.4, 'b');
  put(g, MID + 1, y + 1.4, 'b');
  put(g, MID, y + 0.8, 'n');
  put(g, MID - 1.4, y - 0.4, 'e');
  put(g, MID + 1.4, y - 0.4, 'e');
  put(g, MID - 2, y + 0.8, 'c');
  put(g, MID + 2, y + 0.8, 'c');
  if (hasNut(frame)) acorn(g, MID, y + 2.8);
  if (frame === SQUIRREL_FRAMES.nibble[0] || frame === SQUIRREL_FRAMES.nibble[1]) {
    const bob = frame === SQUIRREL_FRAMES.nibble[1] ? 0.8 : 0;
    acorn(g, MID, 10.4 - bob);
    put(g, MID - 2, 10, 'w');
    put(g, MID + 2, 10, 'w');
  }
  outline(g);
  return g;
}

function back(frame: number): SoftGrid {
  const g = softGrid(W, H);
  const up = sitsUp(frame);
  const step = frame === 1 || frame === 4 ? 1 : frame === 2 || frame === 5 ? -1 : 0;
  const y = up ? 5.6 : 7.4;
  for (const way of [-1, 1]) {
    capsule(g, MID + way * 1.7, y - 1.4, MID + way * 2, y - 2.2, 0.5, 'w');
    put(g, MID + way * 2.2, y - 3.2, 't');
  }
  ellipse(g, MID, y, 2.8, 2.2, 'w');
  ellipse(g, MID, 11.6, 3.2, up ? 3.3 : 2.9, 'w', 's');
  for (const way of [-1, 1]) put(g, MID + way * 2, way === step ? GROUND - 1 : GROUND, 's');
  // The tail hangs down over its back, tip to one side.
  const sway = step * 0.5;
  edge(g, MID, 13, MID + 1 + sway, 9, 2.6);
  edge(g, MID + 1 + sway, 9, MID + 3.4 + sway, 6.6, 1.9);
  capsule(g, MID, 13, MID + 1 + sway, 9, 1.7, 't');
  capsule(g, MID + 1 + sway, 9, MID + 3.4 + sway, 6.6, 1, 't');
  capsule(g, MID, 13, MID + 1 + sway, 9, 0.5, 'l');
  outline(g);
  return g;
}

/** On the trunk, going up: seen from behind, paws out to both sides, its tail trailing below. */
function climbing(beat: number): SoftGrid {
  const g = softGrid(CLIMB_W, SQUIRREL_CLIMB_H);
  const mid = 5;
  const reach = beat === 0 ? 1 : -1;
  for (const way of [-1, 1]) {
    capsule(g, mid + way * 1.6, 7, mid + way * 3, 6 - way * reach, 0.5, 's');
    capsule(g, mid + way * 1.6, 10, mid + way * 3, 11 + way * reach, 0.5, 's');
    put(g, mid + way * 2, 1.2, 't');
  }
  ellipse(g, mid, 8.6, 2.5, 3.2, 'w', 's');
  capsule(g, mid - 1.4, 5.8, mid + 1.4, 5.8, 0.3, 's');
  ellipse(g, mid, 3.8, 2.3, 2, 'w');
  edge(g, mid, 11.6, mid + reach * 0.5, 14.6, 2.5);
  capsule(g, mid, 12, mid + reach * 0.5, 15, 1.6, 't');
  capsule(g, mid, 12.4, mid + reach * 0.5, 15, 0.5, 'l');
  outline(g);
  return g;
}

/** The same picture upside down (head first down the trunk), and with its top rows hidden. */
function turned(picture: PixelCanvas, upsideDown: boolean, hidden: number): PixelCanvas {
  const out = createPixelCanvas(picture.width, picture.height);
  for (let y = hidden; y < picture.height; y++) {
    const from = upsideDown ? picture.height - 1 - y : y;
    for (let x = 0; x < picture.width; x++) {
      if (isOpaqueAt(picture, x, from)) setPixel(out, x, y, getPixel(picture, x, from));
    }
  }
  return out;
}

const COLOURS: Readonly<Record<string, Rgba>> = {
  w: hexToRgba('#d97c43'),
  s: hexToRgba('#b55c2e'),
  t: hexToRgba('#c4662f'),
  b: hexToRgba('#fdeed6'),
  l: hexToRgba('#eda668'),
  u: hexToRgba('#f0cf8c'),
  h: hexToRgba('#6a4630'),
  c: hexToRgba('#f0a07c'),
  d: hexToRgba('#8f4a2a'),
  e: hexToRgba('#2b1a16'),
  n: hexToRgba('#3a2420'),
};
const DRAW: Readonly<Record<SquirrelView, (frame: number) => SoftGrid>> = { side, front, back };

export function paintSquirrelSprites(): SpriteSource[] {
  const onTrunk = [0, 1].map((beat) => paintCreature(climbing(beat), COLOURS, 'ld'));
  const climb = [false, true].flatMap((down) =>
    onTrunk.flatMap((picture) =>
      Array.from({ length: SQUIRREL_CLIMB_H + 1 }, (_, hidden) => turned(picture, down, hidden)),
    ),
  );
  return [
    ...SQUIRREL_VIEWS.map((view) => ({
      key: squirrelKey(view),
      frames: Array.from({ length: SQUIRREL_FRAME_COUNT }, (_, frame) =>
        paintCreature(DRAW[view](frame), COLOURS, 'enuhlcd'),
      ),
    })),
    { key: SQUIRREL_CLIMB_KEY, frames: climb },
  ];
}
