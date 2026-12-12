// A curl of steam rising from something hot (the cocoa pot, a cup): where a wisp is now, and which
// of its two shapes it shows; null in the gap before the next one.

/** Seconds from one curl to the next. */
const LIFE_SECONDS = 2.2;
/** It shows for this much of its life. */
const SHOWN = 0.8;

export interface Wisp {
  readonly risePx: number;
  readonly shape: 0 | 1;
}

export function wispAt(seconds: number, phase: number, risePx: number): Wisp | null {
  const age = (seconds / LIFE_SECONDS + phase) % 1;
  if (age >= SHOWN) return null;
  return { risePx: Math.round(age * risePx), shape: Math.floor(age * 4) % 2 === 0 ? 0 : 1 };
}
