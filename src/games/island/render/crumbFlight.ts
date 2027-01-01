// Where each crumb for the ducks is: flying in an arc from your hand, then bobbing on the water until
// it is eaten, one after another. Pure.
import type { DuckMeal } from '../core/systems/ducks';

/** Round the spot the mother duck makes for (px), on both sides of her, so they show. */
const LANDS: readonly (readonly [dx: number, dy: number])[] = [
  [-13, 1],
  [12, 3],
  [-9, 6],
  [14, -3],
  [-15, -4],
  [8, 7],
  [2, 8],
];
export const CRUMB_COUNT = LANDS.length;
const FLIGHT_SECONDS = 0.55;
const APART_SECONDS = 0.04;
const ARC_PX = 12;
/** From your hand, this far above the middle of your feet. */
const HAND_UP_PX = 7;
const BOB_SECONDS = 0.8;

/** Map pixels, and how far up in the air it is; null: eaten, or not thrown yet. */
export function crumbAt(
  meal: DuckMeal,
  i: number,
): { readonly x: number; readonly y: number; readonly upPx: number } | null {
  const land = LANDS[i];
  // (Eaten in turn; the last one goes just before they look up.)
  if (!land || i >= Math.ceil((meal.left / meal.seconds) * CRUMB_COUNT)) return null;
  const t = (meal.age - i * APART_SECONDS) / FLIGHT_SECONDS;
  if (t < 0) return null;
  const x = meal.x + land[0];
  const y = meal.y + land[1];
  if (t >= 1) {
    const bob = Math.floor(meal.age / BOB_SECONDS + i * 0.37) % 2;
    return { x, y: y + bob, upPx: 0 };
  }
  return {
    x: Math.round(meal.from.x + (x - meal.from.x) * t),
    y: Math.round(meal.from.y + (y - meal.from.y) * t),
    upPx: Math.round(Math.sin(Math.PI * t) * ARC_PX + HAND_UP_PX * (1 - t)),
  };
}
