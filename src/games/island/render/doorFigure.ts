// Somebody stepping through a front door: where their feet are, and how much of them the doorway still
// shows. Up to the sill they walk in front of the wall; past it, only what is in the doorway can be seen.
import type { BufferAttribute, PlaneGeometry } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';

/** A box in map pixels (y downwards). */
export interface PxBox {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** So far over the sill they stand when they are in (map px). */
const INSIDE_PX = 3;

/** Where their feet are `done` (0..1) of the way through, between `outside` and the room behind the `sill`. */
export function footOnTheWay(
  outside: number,
  sill: number,
  way: 'in' | 'out',
  done: number,
): number {
  const along = Math.min(Math.max(way === 'in' ? done : 1 - done, 0), 1);
  return Math.round(outside + (sill - INSIDE_PX - outside) * along);
}

/** What can be seen of a figure (its sprite's box) with its feet at `footY`; null if nothing. */
export function seenThrough(figure: PxBox, footY: number, doorway: PxBox): PxBox | null {
  if (footY > doorway.bottom) return figure;
  const seen = {
    left: Math.max(figure.left, doorway.left),
    right: Math.min(figure.right, doorway.right),
    top: Math.max(figure.top, doorway.top),
    bottom: Math.min(figure.bottom, doorway.bottom),
  };
  return seen.right > seen.left && seen.bottom > seen.top ? seen : null;
}

/** Cuts a sprite's plane down to `seen`, a part of its box `figure` (the plane stays centred on the whole). */
export function cutToSeen(
  geometry: PlaneGeometry,
  frame: AtlasFrame,
  frameIndex: number,
  figure: PxBox,
  seen: PxBox,
): void {
  const middleX = (figure.left + figure.right) / 2;
  const middleY = (figure.top + figure.bottom) / 2;
  const [left, right] = [seen.left - middleX, seen.right - middleX];
  // (World y grows upwards.)
  const [top, bottom] = [middleY - seen.top, middleY - seen.bottom];
  const position = geometry.getAttribute('position') as BufferAttribute;
  position.array.set([left, top, 0, right, top, 0, left, bottom, 0, right, bottom, 0]);
  position.needsUpdate = true;
  const uOf = (x: number): number =>
    frame.u0 +
    frameIndex * frame.frameStrideU +
    ((x - figure.left) / frame.width) * (frame.u1 - frame.u0);
  const vOf = (y: number): number =>
    frame.vTop + ((y - figure.top) / frame.height) * (frame.vBottom - frame.vTop);
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const [u0, u1, v0, v1] = [uOf(seen.left), uOf(seen.right), vOf(seen.top), vOf(seen.bottom)];
  uv.array.set([u0, v0, u1, v0, u0, v1, u1, v1]);
  uv.needsUpdate = true;
}
