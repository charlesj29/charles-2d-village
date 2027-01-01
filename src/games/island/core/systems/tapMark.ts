// The little mark a tap leaves, so you see it was felt and where you are going: a ring on the ground,
// corners round whoever or whatever you tapped, or a small cross where there is no way. Pure.
import type { Spot } from './bodies';
import type { Box } from './tapAim';

export type TapMark =
  | { readonly kind: 'ground' | 'nowhere'; readonly x: number; readonly y: number; age: number }
  /** `who`: somebody who may be walking; the box is round their feet as they were then. */
  | { readonly kind: 'thing'; readonly box: Box; readonly who: Follow | null; age: number };

interface Follow {
  readonly at: Spot;
  readonly fromX: number;
  readonly fromY: number;
}

/** A mark is seen at least this long, however short the way; the cross only this long. */
const LEAST_SECONDS = 0.45;

export function markThing(box: Box, who: Spot | null = null): TapMark {
  return { kind: 'thing', box, who: who && { at: who, fromX: who.x, fromY: who.y }, age: 0 };
}

/** One step older; null when its time is over (`walking`: still on the way there). */
export function stepTapMark(
  mark: TapMark | null,
  walking: boolean,
  stepSeconds: number,
): TapMark | null {
  if (!mark) return null;
  mark.age += stepSeconds;
  return mark.age < LEAST_SECONDS || (walking && mark.kind !== 'nowhere') ? mark : null;
}

/** Where a thing's corners are now. */
export function markedBox(mark: Extract<TapMark, { kind: 'thing' }>): Box {
  const { box, who } = mark;
  if (!who) return box;
  const [dx, dy] = [who.at.x - who.fromX, who.at.y - who.fromY];
  return {
    left: box.left + dx,
    top: box.top + dy,
    right: box.right + dx,
    bottom: box.bottom + dy,
  };
}
