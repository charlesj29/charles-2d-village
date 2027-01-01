// How the hearts float up over an animal: three, one after another, each popping up, swaying a little
// as it rises, and shrinking away. Pure.
import { HEART_FRAMES } from '../assets/paintPetting';

export const HEART_COUNT = 3;
const APART_SECONDS = 0.45;
const LIFE_SECONDS = 1.4;
const RISE_PX = 15;
/** To the side each starts (px), and how far it sways. */
const ASIDE_PX = [0, 6, -5] as const;
const SWAY_PX = 1.5;
/** Popping up, and shrinking away, at the ends of its life (shares of it). */
const POPS_UNTIL = 0.12;
const SHRINKS_FROM = 0.72;
const GONE_FROM = 0.88;

export interface HeartPlace {
  readonly dx: number;
  readonly upPx: number;
  readonly frame: number;
}

/** Heart number `i`, `age` seconds after the stroke; null: not there. `calm`: one still heart. */
export function heartAt(i: number, age: number, calm: boolean): HeartPlace | null {
  if (calm) {
    return i === 0 && age < LIFE_SECONDS ? { dx: 0, upPx: 2, frame: HEART_FRAMES.whole } : null;
  }
  const t = (age - i * APART_SECONDS) / LIFE_SECONDS;
  if (t < 0 || t >= 1) return null;
  const frame =
    t < POPS_UNTIL || (t >= SHRINKS_FROM && t < GONE_FROM)
      ? HEART_FRAMES.small
      : t >= GONE_FROM
        ? HEART_FRAMES.tiny
        : HEART_FRAMES.whole;
  // (Quick at first, then hanging in the air.)
  const upPx = Math.round(RISE_PX * (1 - (1 - t) * (1 - t)));
  return { dx: (ASIDE_PX[i] ?? 0) + Math.round(Math.sin(t * 5 + i * 2) * SWAY_PX), upPx, frame };
}
