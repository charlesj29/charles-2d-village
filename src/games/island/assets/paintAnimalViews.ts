// The village animals seen from the front (coming towards you) and from the
// back (going away), soft and round like their side views. Same frames as the
// side strips (see `animalFrames.ts`); resting poses are drawn simply, since
// the renderer shows those from the side.
import { ANIMAL_FRAMES } from './animalFrames';
import { eye } from './paintCreature';
import { capsule, ellipse, outline, put, softGrid, type SoftGrid } from './softShapes';

const SIZE = 16;
const MID = 7.5;

/** Two little legs; one lifts (shorter) on each walking step. */
function legs(
  g: SoftGrid,
  frame: number,
  walk: readonly number[],
  spread: number,
  top: number,
  letter: string,
): void {
  const lift = frame === walk[0] ? 1 : frame === walk[1] ? -1 : 0;
  capsule(g, MID - spread, top, MID - spread, lift > 0 ? 13.6 : 14.4, 0.5, letter);
  capsule(g, MID + spread, top, MID + spread, lift < 0 ? 13.6 : 14.4, 0.5, letter);
}

/** A hen, or (with `rooster`) the rooster with his dark sickle tail and golden head. */
export function chickenView(frame: number, front: boolean, rooster = false): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  const f = ANIMAL_FRAMES.chicken;
  const resting = frame === f.huddle || frame === f.sleep;
  const head = rooster ? 'h' : 'w';
  if (!resting) legs(g, frame, f.walk, 1.4, 12, 'y');
  const bodyY = resting ? 11.4 : 10.2;
  if (rooster && front) {
    // From the front, the sickle tail just shows behind the body on each side.
    capsule(g, MID - 3.2, bodyY - 0.6, MID - 5.4, bodyY - 4, 1, 'k');
    capsule(g, MID + 3.2, bodyY - 0.6, MID + 5.4, bodyY - 4, 1, 'k');
    put(g, MID + 5.2, bodyY - 3.8, 'g');
  } else if (rooster) {
    // From behind, a dark tuft of tail feathers over the back.
    capsule(g, MID - 0.7, bodyY - 1, MID - 0.9, bodyY - 5.2, 1.4, 'k');
    capsule(g, MID + 0.9, bodyY - 1, MID + 1.3, bodyY - 4.6, 1.2, 'k');
    put(g, MID - 0.8, bodyY - 4.6, 'g');
  } else if (!front) capsule(g, MID, bodyY - 1, MID, bodyY - 5, 1.3, 'w'); // the tail tuft, seen from behind
  ellipse(g, MID, bodyY - 0.4, 5.5, 4, 'w', 's');
  ellipse(g, MID - 4.6, bodyY, 1.3, 2.2, 's'); // wings at the sides
  ellipse(g, MID + 4.6, bodyY, 1.3, 2.2, 's');
  const peck = frame === f.peck;
  const hy = resting ? 7 : peck ? 8.6 : 5.6;
  if (front || peck) ellipse(g, MID, hy, 3.4, 2.5, head);
  else ellipse(g, MID, hy + 0.4, 3, 2.2, head); // the back of the head
  put(g, MID - 0.5, hy - 2.4, 'r'); // comb
  put(g, MID + 0.5, hy - 2.6, 'r');
  if (rooster) put(g, MID, hy - 3.4, 'r');
  if (front) {
    for (const x of [7, 8]) {
      put(g, x, hy + 0.9, 'y'); // beak
      put(g, x, hy + 1.9, 'r'); // wattle
    }
    if (frame === f.sleep) {
      put(g, 6, hy - 0.2, 'z');
      put(g, 9, hy - 0.2, 'z');
    } else {
      put(g, 6, hy - 0.4, 'e');
      put(g, 9, hy - 0.4, 'e');
    }
    put(g, MID - 2.4, hy + 0.9, 'p');
    put(g, MID + 2.4, hy + 0.9, 'p');
  }
  outline(g);
  return g;
}

/** A chick from the front or behind: a fluffy yellow ball with a round head. */
export function chickView(frame: number, front: boolean): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  const f = ANIMAL_FRAMES.chick;
  const resting = frame === f.huddle || frame === f.sleep;
  if (!resting) legs(g, frame, f.walk, 1, 13.4, 'y');
  const bodyY = resting ? 12.8 : 12;
  ellipse(g, MID, bodyY - 0.4, 3.9, 2.8, 'w', 's');
  const hy = resting ? 10.6 : frame === f.peck ? 11.4 : 9.2;
  ellipse(g, MID, hy - 0.2, 3.2, 2.3, 'w');
  if (front) {
    for (const x of [7, 8]) put(g, x, hy + 0.8, 'y');
    const lid = frame === f.sleep ? 'z' : 'e';
    put(g, 6, hy - 0.3, lid);
    put(g, 9, hy - 0.3, lid);
  } else put(g, MID, bodyY - 2.4, 's'); // a tuft of fluff at the back
  outline(g);
  return g;
}

/** Pointy ears either side of a round head. */
function ears(g: SoftGrid, hy: number): void {
  for (const way of [-1, 1]) {
    capsule(g, MID + way * 2.4, hy - 1.4, MID + way * 2.6, hy - 2.2, 0.9, 'g');
    put(g, MID + way * 2.9, hy - 3.2, 'g'); // a pointed tip
  }
}

export function catView(frame: number, front: boolean): SoftGrid {
  const g = softGrid(SIZE, SIZE);
  const f = ANIMAL_FRAMES.cat;
  const walking = frame === f.walk[0] || frame === f.walk[1];
  const flick = frame === f.flick;
  // The tail: curled round the paws, flicked up, or held up while walking.
  if (front) {
    if (flick) capsule(g, MID + 3, 12.6, MID + 5.4, 9, 0.8, 'g');
    else if (!walking) capsule(g, MID + 2.6, 13.8, MID + 5.4, 12.8, 0.8, 'g');
  }
  if (walking) legs(g, frame, f.walk, 1.6, 11.6, front ? 'c' : 'd');
  const bodyRx = front ? 4.9 : 5;
  ellipse(g, MID, walking ? 10.4 : 10.8, bodyRx, walking ? 3.4 : 3.8, 'g', 'd');
  if (front) {
    ellipse(g, MID, walking ? 11 : 11.6, 2.4, walking ? 2 : 2.4, 'c'); // white chest
    if (!walking) {
      put(g, MID - 1, 14, 'c'); // front paws
      put(g, MID + 1, 14, 'c');
    }
  } else {
    // From behind: the stripes down the back, and the tail held up to one side.
    for (const y of [9.6, 11.6]) {
      capsule(g, MID - 2.6, y, MID - 1.6, y + 0.4, 0.5, 'd');
      capsule(g, MID + 1.6, y + 0.4, MID + 2.6, y, 0.5, 'd');
    }
    const way = flick ? -1 : 1;
    capsule(g, MID + way, 13, MID + way * 4.8, 12.4, 0.8, 'g');
    capsule(g, MID + way * 4.8, 12.4, MID + way * 5.4, 8.6, 0.8, 'g');
    put(g, MID + way * 5.2, 11, 'd');
    put(g, MID + way * 5.4, 8.4, 'c');
  }
  const hy = walking ? 6.6 : 6.4;
  if (!front) ellipse(g, MID, hy + 1, 3.8, 2.6, 'd'); // the head's shade on its back
  ellipse(g, MID, hy, 3.9, 2.8, 'g');
  ears(g, hy);
  for (const x of [7, 8]) put(g, x, hy - 2.4, 'd'); // a tabby stripe on the brow
  if (front) {
    ellipse(g, MID, hy + 1.4, 1.8, 1.1, 'c'); // white muzzle
    for (const x of [7, 8]) put(g, x, hy + 0.8, 'n');
    if (frame === f.sleep) {
      for (const x of [5, 6, 9, 10]) put(g, x, hy - 0.2, 'z');
    } else for (const x of [6, 9]) eye((ex, ey, l) => put(g, ex, ey, l), x, hy - 1);
    put(g, MID - 2.9, hy + 1.2, 'p');
    put(g, MID + 2.9, hy + 1.2, 'p');
  }
  outline(g);
  return g;
}
