// Skate marks: where a glide leaves its scratch, and which way it runs. Pure (the component keeps
// the marks and ages them by the frame time).
import type { SkateMarkWay } from '../assets/paintSkateMarks';

export interface SkateMark {
  /** Map pixels: the scratch's middle. */
  readonly x: number;
  readonly y: number;
  readonly way: SkateMarkWay;
  /** Seconds since it was made. */
  age: number;
}

/** The blades are a little below the middle of the feet box. */
const BLADES_BELOW_PX = 2;
/** Nearer a straight line than this (tan 22.5°), and it runs straight, not slanting. */
const STRAIGHT = 0.414;

/** Which way a scratch runs for a glide of (dx, dy) (map px, y down). */
export function markWay(dx: number, dy: number): SkateMarkWay {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ay <= ax * STRAIGHT) return 'across';
  if (ax <= ay * STRAIGHT) return 'along';
  return dx * dy > 0 ? 'falling' : 'rising';
}

/** The scratch a glide leaves at the feet (`x`, `y`: the middle of the feet box). */
export function skateMark(x: number, y: number, dx: number, dy: number): SkateMark {
  return { x: Math.round(x), y: Math.round(y + BLADES_BELOW_PX), way: markWay(dx, dy), age: 0 };
}
