// The shadow of somebody at home, seen on the lit glass: they stand a while, then walk over to another
// window (or out of sight, behind the wall by the door).
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../core/config';

type Settings = Pick<IslandConfig['homeLife'], 'shadowPace' | 'shadowStays'>;

export interface WindowShadow {
  /** Where they stand, and are off to: pixels to the right of the front door's middle. */
  x: number;
  goal: number;
  /** Seconds they still stay where they are. */
  stays: number;
}

/** Just in at the door. */
export const atTheDoor = (): WindowShadow => ({ x: 0, goal: 0, stays: 0 });

/** One frame. `windowX`: how far the windows are to either side of the door. */
export function stepWindowShadow(
  shadow: WindowShadow,
  windowX: number,
  seconds: number,
  rng: Rng,
  { shadowPace, shadowStays }: Settings,
): void {
  if (shadow.x !== shadow.goal) {
    const step = shadowPace * seconds;
    const left = shadow.goal - shadow.x;
    shadow.x = Math.abs(left) <= step ? shadow.goal : shadow.x + Math.sign(left) * step;
    return;
  }
  shadow.stays -= seconds;
  if (shadow.stays > 0) return;
  const elsewhere = [-windowX, 0, windowX].filter((x) => x !== shadow.goal);
  shadow.goal = rng.pick(elsewhere);
  shadow.stays = rng.range(shadowStays[0], shadowStays[1]);
}
