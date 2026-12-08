// How a beach crab gets about, as plain timing: a quick sideways scuttle along the shore, one way
// and then (next time) back, with a stop between in which it raises its claws a moment. Pure.

/** Each crab's round (seconds; later crabs a little slower, so they never move in step). */
export const CRAB_ROUND = {
  base: 6.5,
  spread: 1.3,
  scuttle: 1.2,
  clawsFrom: 3,
  clawsFor: 0.6,
} as const;
/** How far either side of its spot it goes (map pixels), and how fast its legs swap (seconds). */
const REACH_PX = 5;
const STEP_SECONDS = 0.08;

export type CrabPose = 'step' | 'stride' | 'claws';

/** Where crab `n` is along the shore (map px from its spot) and how it holds itself, `seconds` in. */
export function crabAt(seconds: number, n: number): { offset: number; pose: CrabPose } {
  const length = CRAB_ROUND.base + n * CRAB_ROUND.spread;
  const shifted = seconds + n * 1.7;
  const round = Math.floor(shifted / length);
  const t = shifted - round * length;
  // Odd rounds come back the way the even ones went.
  const from = round % 2 === 0 ? -REACH_PX : REACH_PX;
  if (t < CRAB_ROUND.scuttle) {
    const p = t / CRAB_ROUND.scuttle;
    const legs = Math.floor(t / STEP_SECONDS) % 2 === 0 ? 'step' : 'stride';
    return { offset: Math.round(from + -2 * from * p), pose: legs };
  }
  const clawsUp = t >= CRAB_ROUND.clawsFrom && t < CRAB_ROUND.clawsFrom + CRAB_ROUND.clawsFor;
  return { offset: -from, pose: clawsUp ? 'claws' : 'step' };
}
