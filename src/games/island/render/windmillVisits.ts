// The windmill's small comings and goings, as plain timing: a bird that flies in to sit on the
// cap a while, then flies off; flour puffing out at the door. Pure, so the timings are tested.
// (Offsets are rounded with `+ 0` so they never come out as -0.)

/** The bird's visit, once per cycle: flying in, sitting, flying off, then away (seconds). */
export const CAP_BIRD = { cycle: 46, flight: 1.3, sits: 18, turnEvery: 5.5 } as const;
/** It flies in from up and to the right, and off up and to the left (map pixels from its perch). */
const ARRIVES_FROM = { x: 34, y: -26 } as const;
const LEAVES_TO = { x: -40, y: -30 } as const;
/** Each wing beat (seconds per frame). */
const FLAP_SECONDS = 0.09;

export type CapBirdPose = 'stand' | 'blink' | 'wingsUp' | 'wingsDown';

export interface CapBird {
  /** Map pixels from the perch (y grows downwards). */
  readonly dx: number;
  readonly dy: number;
  readonly pose: CapBirdPose;
  readonly facing: 'left' | 'right';
}

/** Which visit a time falls in (each decides on its own whether the bird comes at all). */
export const capBirdCycle = (seconds: number): number => Math.floor(seconds / CAP_BIRD.cycle);

/** Where the bird is `seconds` into the scene, or null while it is away. */
export function capBirdAt(seconds: number): CapBird | null {
  const t = seconds - capBirdCycle(seconds) * CAP_BIRD.cycle;
  const { flight, sits } = CAP_BIRD;
  const flapping: CapBirdPose =
    Math.floor(seconds / FLAP_SECONDS) % 2 === 0 ? 'wingsUp' : 'wingsDown';
  if (t < flight) {
    // Gliding down in, slowing as it lands.
    const left = 1 - t / flight;
    const ease = left * left;
    return {
      dx: Math.round(ARRIVES_FROM.x * ease) + 0,
      dy: Math.round(ARRIVES_FROM.y * ease) + 0,
      pose: flapping,
      facing: 'left',
    };
  }
  const sat = t - flight;
  if (sat < sits) {
    const turned = Math.floor(sat / CAP_BIRD.turnEvery) % 2 === 1;
    const blinking = sat % 3.1 < 0.14;
    return { dx: 0, dy: 0, pose: blinking ? 'blink' : 'stand', facing: turned ? 'right' : 'left' };
  }
  const off = sat - sits;
  if (off < flight) {
    const p = off / flight;
    return {
      dx: Math.round(LEAVES_TO.x * p) + 0,
      dy: Math.round(LEAVES_TO.y * p * p) + 0,
      pose: flapping,
      facing: 'left',
    };
  }
  return null;
}

/** Flour at the door: a puff every so often, rising and drifting as it grows (seconds, map px). */
export const FLOUR_PUFF = { every: 3.4, life: 1.6, risePx: 6, driftPx: 5 } as const;

export interface FlourPuff {
  readonly dx: number;
  readonly dy: number;
  /** 0, 1 or 2: the puff's size as it spreads. */
  readonly size: number;
}

/** The puff out at the door `seconds` in (the `n`th of two, out of step), or null between puffs. */
export function flourPuffAt(seconds: number, n: number): FlourPuff | null {
  const shifted = seconds + n * (FLOUR_PUFF.every / 2);
  const round = Math.floor(shifted / FLOUR_PUFF.every);
  const t = shifted - round * FLOUR_PUFF.every;
  if (t >= FLOUR_PUFF.life) return null;
  const p = t / FLOUR_PUFF.life;
  // Every other puff drifts the other way, as the draught through the door shifts.
  const way = round % 2 === 0 ? 1 : -1;
  return {
    dx: Math.round(way * FLOUR_PUFF.driftPx * p) + 0,
    dy: -Math.round(FLOUR_PUFF.risePx * p) + 0,
    size: Math.min(2, Math.floor(p * 3)),
  };
}
