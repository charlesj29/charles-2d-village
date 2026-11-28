// The floating joystick on phones: a drag (from where the finger first came
// down) becomes a walking direction. Eight ways, so diagonals walk diagonally;
// further out runs. The player faces along the drag (on a diagonal it keeps
// facing the way it already faces if that's one of the two, so it doesn't
// flicker). Pure.
import type { Direction } from '../entities/player';
import type { MovementIntent } from './controls';

export interface StickSettings {
  /** Shorter drags than this (CSS pixels) don't move the player. */
  readonly deadZonePx: number;
  /** Drags at least this long (CSS pixels) run. */
  readonly runPx: number;
}

const EIGHTH_TURN = Math.PI / 4;

/**
 * The walking intent for a drag of (dx, dy) CSS pixels (y down, like the map), or null inside
 * the dead zone. `facing` is the way the player faces now.
 */
export function stickIntent(
  dx: number,
  dy: number,
  facing: Direction,
  settings: StickSettings,
): MovementIntent | null {
  const length = Math.hypot(dx, dy);
  if (length < settings.deadZonePx) return null;
  // Snap to the nearest of the eight ways.
  const angle = Math.round(Math.atan2(dy, dx) / EIGHTH_TURN) * EIGHTH_TURN;
  const stepX = Math.round(Math.cos(angle));
  const stepY = Math.round(Math.sin(angle));
  const horizontal: Direction = stepX > 0 ? 'right' : 'left';
  const vertical: Direction = stepY > 0 ? 'down' : 'up';
  let face: Direction;
  if (stepY === 0) face = horizontal;
  else if (stepX === 0) face = vertical;
  else face = facing === horizontal || facing === vertical ? facing : horizontal;
  return { dx: stepX, dy: stepY, run: length >= settings.runPx, facing: face };
}
