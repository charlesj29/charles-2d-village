// How the small things inside the windmill move, as plain timing (pure, so it can be tested).

/** The rope's grip goes down with your hand and springs back (px down, `seconds` after the pull). */
const PULL = { px: 5, down: 0.18, back: 0.5 } as const;
export function ropeDip(seconds: number): number {
  if (seconds < 0 || seconds >= PULL.down + PULL.back) return 0;
  const share = seconds < PULL.down ? seconds / PULL.down : 1 - (seconds - PULL.down) / PULL.back;
  return Math.round(PULL.px * share);
}

/** A sack set down on the cart: how high over it, `seconds` after it was filled. */
const DROP = { px: 9, seconds: 0.32 } as const;
export const sackDrop = (seconds: number): number =>
  seconds >= DROP.seconds ? 0 : Math.round(DROP.px * (1 - (seconds / DROP.seconds) ** 2));

/** Flour dust at the chute: each puff drifts up and off to one side, growing, then begins again. */
const PUFF = { seconds: 1.5, rise: 9, drift: 8, sizes: 3 } as const;
export function flourPuffAt(
  seconds: number,
  index: number,
): { readonly dx: number; readonly dy: number; readonly size: number } {
  const t = (seconds / PUFF.seconds + index / PUFF.sizes) % 1;
  const side = index % 2 === 0 ? 1 : -1;
  return {
    dx: Math.round(side * (3 + t * PUFF.drift)) - 2,
    dy: Math.round(3 - t * PUFF.rise),
    size: Math.min(PUFF.sizes - 1, Math.floor(t * PUFF.sizes)),
  };
}

/** The mouse looks out for a while, now and then (seconds). */
const MOUSE = { every: 11, looks: 4.5, from: 3 } as const;
export function mouseUp(seconds: number): boolean {
  const t = seconds % MOUSE.every;
  return t >= MOUSE.from && t < MOUSE.from + MOUSE.looks;
}

/** Flour in the sunlight: motes that sink slowly through each window's beam (map px). */
const BEAMS = [8, 10] as const;
const MOTES = { top: 34, falls: 44, seconds: 13, leans: 0.4, spread: 8, tile: 16 } as const;
export function moteAt(
  seconds: number,
  index: number,
  isGrinding: boolean,
): { readonly x: number; readonly y: number } {
  const beam = BEAMS[index % BEAMS.length] ?? BEAMS[0];
  // (Each has its own place across the beam and its own start: golden-ratio steps never bunch up.)
  const own = (index * 0.618) % 1;
  const t = (seconds / MOTES.seconds + own) % 1;
  const sway = Math.sin(seconds * (isGrinding ? 1.6 : 0.7) + index * 2.1) * 2;
  const across = 3 + ((index * 0.382) % 1) * MOTES.spread;
  return {
    x: Math.round(beam * MOTES.tile + across + t * MOTES.falls * MOTES.leans + sway),
    y: Math.round(MOTES.top + t * MOTES.falls),
  };
}
