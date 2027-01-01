// What a fingertip meant. A tile is small on a phone (about 24 CSS pixels; a fingertip wants twice
// that), so a tap just beside somebody, or something to use, counts for them. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { Spot } from './bodies';

/** A rectangle on the map (pixels; y grows downwards). */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Something a tap can be for. */
export interface Tappable {
  /** What you see of it. */
  readonly box: Box;
  /** The tile to tap for it. */
  readonly tile: TilePoint;
  /** Somebody who may walk on meanwhile: their feet, as they move. */
  readonly who?: Spot;
}

/** How much of somebody shows round their feet: a villager, and the cat or the puppy. */
const PERSON = { side: 8, above: 21, below: 3 };
const PET = { side: 8, above: 11, below: 3 };

function bodyBox(at: Spot, { side, above, below }: typeof PERSON): Box {
  return { left: at.x - side, top: at.y - above, right: at.x + side, bottom: at.y + below };
}
export const personBox = (at: Spot): Box => bodyBox(at, PERSON);
export const petBox = (at: Spot): Box => bodyBox(at, PET);

export function tileBox(tile: TilePoint, tileSizePx: number): Box {
  return {
    left: tile.x * tileSizePx,
    top: tile.y * tileSizePx,
    right: (tile.x + 1) * tileSizePx,
    bottom: (tile.y + 1) * tileSizePx,
  };
}

/** How far a point is from a box (0: on it). */
export function gapTo(point: Spot, { left, top, right, bottom }: Box): number {
  return Math.hypot(
    Math.max(left - point.x, 0, point.x - right),
    Math.max(top - point.y, 0, point.y - bottom),
  );
}

/** The thing nearest the tap, no further off than `slackPx`; of several it is on, the one in front. */
export function aimAt(point: Spot, things: readonly Tappable[], slackPx: number): Tappable | null {
  let best: Tappable | null = null;
  let nearest = slackPx;
  for (const thing of things) {
    const gap = gapTo(point, thing.box);
    const inFront = gap === nearest && best !== null && thing.box.bottom > best.box.bottom;
    if (gap < nearest || inFront || (gap === nearest && best === null)) {
      best = thing;
      nearest = gap;
    }
  }
  return best;
}
