// The fingers on the screen, each on its own: one may hold the joystick while another rests or taps.
// Pure; `TapToWalk` feeds it the pointer events.
import type { Spot } from '../core/systems/bodies';
import { ringMiddle } from '../core/systems/stick';

/** A press that moves less than this (CSS px) is a tap, however long it is held. */
const TAP_SLOP_PX = 12;

export interface Press {
  readonly touch: boolean;
  /** Where the finger came down, or the middle of the joystick's ring since (CSS px). */
  from: Spot;
  /** Where the finger is now (CSS px). */
  at: Spot;
  /** Somebody's other thumb was at work meanwhile: letting go is no tap. */
  idle: boolean;
}

export class Presses {
  private readonly down = new Map<number, Press>();
  private holder: number | null = null;

  /** The finger on the joystick, if one is. */
  get stick(): Press | null {
    return this.holder === null ? null : (this.down.get(this.holder) ?? null);
  }

  start(id: number, at: Spot, touch: boolean): void {
    this.down.set(id, { touch, from: at, at, idle: false });
  }

  /** Returns true when this move brings the joystick up. */
  move(id: number, at: Spot, reachPx: number): boolean {
    const press = this.down.get(id);
    if (!press) return false;
    press.at = at;
    if (this.holder === id) press.from = ringMiddle(press.from, at, reachPx);
    if (!press.touch || this.holder !== null) return false;
    if (!hasMoved(press)) return false;
    this.holder = id;
    for (const other of this.down.values()) if (other !== press) other.idle = true;
    return true;
  }

  /** The finger is gone. Returns whether it was a tap, and whether another is on the joystick. */
  end(id: number, at: Spot): { readonly tap: boolean; readonly steering: boolean } | null {
    const press = this.down.get(id);
    if (!press) return null;
    press.at = at;
    const tap = this.holder !== id && !press.idle && !hasMoved(press);
    this.drop(id);
    return { tap, steering: this.holder !== null };
  }

  drop(id: number): void {
    this.down.delete(id);
    if (this.holder === id) this.holder = null;
  }

  clear(): void {
    this.down.clear();
    this.holder = null;
  }
}

const hasMoved = ({ from, at }: Press): boolean =>
  Math.hypot(at.x - from.x, at.y - from.y) > TAP_SLOP_PX;
