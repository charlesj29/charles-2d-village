// The floating joystick on phones: a drag (from where the finger first came
// down) becomes a walking direction. Eight ways, so diagonals walk diagonally;
// at the edge of its ring runs. The player faces along the drag; on a diagonal it shows its
// side (facing left or right), like most top-down pixel games. A thumb resting
// near the line between two ways keeps the way it has (so a tiny wobble never
// flips the direction, or the sprite, back and forth). Pure.
import type { Direction } from '../entities/player';
import type { Spot } from './bodies';
import type { MovementIntent } from './controls';

export interface StickSettings {
  /** Shorter drags than this (CSS pixels) don't move the player. */
  readonly deadZonePx: number;
  /** How far the knob goes from the middle of its ring (CSS pixels); pulled further, the ring comes along. */
  readonly reachPx: number;
  /** Runs from this much of the way out (0..1). */
  readonly runFrom: number;
}

const EIGHTH_TURN = Math.PI / 4;
/** How far past the line between two ways (radians, about 10°) the thumb must go to switch. */
const STICKY_TURN = Math.PI / 18;

/** The angle between two directions (radians, 0..π). */
function turnBetween(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/**
 * Where the middle of the ring is now: the thumb pulls it along once it is further out than the knob
 * goes. So however far the thumb has wandered, turning round takes only the width of the ring.
 */
export function ringMiddle(middle: Spot, thumb: Spot, reachPx: number): Spot {
  const [dx, dy] = [thumb.x - middle.x, thumb.y - middle.y];
  const length = Math.hypot(dx, dy);
  if (length <= reachPx) return middle;
  const on = 1 - reachPx / length;
  return { x: middle.x + dx * on, y: middle.y + dy * on };
}

/**
 * The walking intent for a drag of (dx, dy) CSS pixels (y down, like the map), or null inside
 * the dead zone. `previous`: the intent a moment ago (it is kept near the line between two ways).
 */
export function stickIntent(
  dx: number,
  dy: number,
  settings: StickSettings,
  previous: MovementIntent | null = null,
): MovementIntent | null {
  const length = Math.hypot(dx, dy);
  if (length < settings.deadZonePx) return null;
  const drag = Math.atan2(dy, dx);
  // The way it went a moment ago holds until the drag is clearly past the line to the next way.
  const held =
    previous && (previous.dx !== 0 || previous.dy !== 0)
      ? Math.atan2(previous.dy, previous.dx)
      : null;
  const keep = held !== null && turnBetween(drag, held) < EIGHTH_TURN / 2 + STICKY_TURN;
  // Otherwise the nearest of the eight ways.
  const angle = keep && held !== null ? held : Math.round(drag / EIGHTH_TURN) * EIGHTH_TURN;
  const stepX = Math.round(Math.cos(angle));
  const stepY = Math.round(Math.sin(angle));
  const horizontal: Direction = stepX > 0 ? 'right' : 'left';
  const vertical: Direction = stepY > 0 ? 'down' : 'up';
  // Straight up or down faces that way; anything with a sideways part shows the side view.
  const face: Direction = stepX === 0 ? vertical : horizontal;
  return { dx: stepX, dy: stepY, run: length >= settings.reachPx * settings.runFrom, facing: face };
}
