// Where the rain's streaks are: each drifts through the world, falling and blown
// by the wind, in a pattern that repeats every screenful. Walking on leaves them
// behind (they are not carried along by the camera). Pure.

/** The part of the map in view (map pixels), with its margin. */
export interface RainView {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface RainDrop {
  /** Its place in the pattern (fractions). */
  readonly fx: number;
  readonly fy: number;
  /** Faster or slower than the others. */
  readonly speed: number;
}

/** Slants a streak can be drawn with: pixels it leans over its length. */
export const DROP_LEANS = 3;

/** The same spot in the repeating pattern that lies within [start, start + period). */
function wrap(value: number, start: number, period: number): number {
  return start + ((((value - start) % period) + period) % period);
}

/** A streak's place now: `fallen` and `blown` are how far the rain has come down and drifted. */
export function dropAt(
  drop: RainDrop,
  fallen: number,
  blown: number,
  view: RainView,
): { x: number; y: number } {
  return {
    x: wrap(drop.fx * view.width - blown * drop.speed, view.left, view.width),
    y: wrap(drop.fy * view.height + fallen * drop.speed, view.top, view.height),
  };
}

/** Which slant to draw: the way the rain really moves, over a streak's length. */
export function dropLean(windPx: number, fallPx: number, lengthPx: number): number {
  const lean = Math.round((windPx / fallPx) * lengthPx);
  return Math.max(0, Math.min(DROP_LEANS - 1, lean));
}
