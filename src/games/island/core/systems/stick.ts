// The floating joystick on phones: a drag (from where the finger first came
// down) becomes a walking direction. Eight ways, so diagonals walk diagonally;
// further out runs. The player faces along the drag; on a diagonal it shows its
// side (facing left or right), like most top-down pixel games. Pure.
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
 * the dead zone.
 */
export function stickIntent(
  dx: number,
  dy: number,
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
  // Straight up or down faces that way; anything with a sideways part shows the side view.
  const face: Direction = stepX === 0 ? vertical : horizontal;
  return { dx: stepX, dy: stepY, run: length >= settings.runPx, facing: face };
}
