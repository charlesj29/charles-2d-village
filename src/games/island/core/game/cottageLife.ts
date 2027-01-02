// Slow moments at the cottage: sleeping until morning in your own bed, and a cup of
// tea at the table. Plain functions on the game state, run by the fixed step.
import type { IslandConfig } from '../config';
import { GOOD_MORNING, NOT_SLEEPY, SLEPT_IN } from '../content/cottage';
import { SLEPT_IN_UPSTAIRS, WOKE_UPSTAIRS } from '../content/innRoom';
import { GUEST_ROOM_MAP } from '../world/innRoom';
import { OBJECT_REGISTRY } from '../world/objects';
import type { WorldObject } from '../world/world';
import { duringTimes } from '../systems/dayNight';
import { sleptIn } from '../systems/noticing';
import { sitOn } from '../systems/seat';
import type { GameState } from './gameState';

/** Asleep: the screen darkens, the night passes in the dark, and it brightens on the morning. */
export interface Sleep {
  phase: 'out' | 'asleep' | 'in';
  elapsed: number;
  /** To bed in the small hours: a long lie-in. */
  readonly late: boolean;
}

/** A cup of tea at the table (while you sit at it). */
export interface CottageTea {
  readonly table: WorldObject;
  /** The chair you sit on: the cup goes on your side of the table. */
  readonly chair: WorldObject;
}

type SleepSettings = IslandConfig['sleep'];

/** Into bed: in the evening and at night, off to sleep; by day, not sleepy yet. */
export function goToBed(state: GameState, settings: SleepSettings): void {
  if (!duringTimes(state.timeOfDay, [settings.sleepyFrom, settings.sleepyUntil])) {
    state.dialog = { pages: [NOT_SLEEPY], page: 0 };
    return;
  }
  state.player.moving = false;
  state.autoWalk = null;
  const late = duringTimes(state.timeOfDay, [settings.lateFrom, settings.sleepyUntil]);
  state.sleep = { phase: 'out', elapsed: 0, late };
}

/** One step of the night: fade out, the clock moves on to the morning in the dark, fade in. */
export function stepSleep(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const sleep = state.sleep;
  if (!sleep) return;
  sleep.elapsed += stepSeconds;
  const fade = config.doors.fadeSeconds;
  if (sleep.phase === 'out' && sleep.elapsed >= fade) {
    // Past midnight already, the morning is today's; before it, tomorrow's.
    if (state.timeOfDay >= config.sleep.wakeAt) state.day += 1;
    state.timeOfDay = sleep.late ? config.sleep.sleepInUntil : config.sleep.wakeAt;
    if (sleep.late) sleptIn(state.deeds, state.day + state.timeOfDay);
    state.player.facing = 'down';
    sleep.phase = 'asleep';
    sleep.elapsed = 0;
  } else if (sleep.phase === 'asleep' && sleep.elapsed >= config.sleep.asleepSeconds) {
    sleep.phase = 'in';
    sleep.elapsed = 0;
  } else if (sleep.phase === 'in' && sleep.elapsed >= fade) {
    state.sleep = null;
    const [early, late] =
      state.mapId === GUEST_ROOM_MAP
        ? [WOKE_UPSTAIRS, SLEPT_IN_UPSTAIRS]
        : [GOOD_MORNING, SLEPT_IN];
    state.dialog = { pages: [sleep.late ? late : early], page: 0 };
  }
}

/**
 * A cup of tea at the table: you sit down on the free chair nearest you beside it. False if there
 * is no chair to sit on.
 */
export function makeTea(state: GameState, table: WorldObject, tileSizePx: number): boolean {
  const { width } = OBJECT_REGISTRY[table.kind].footprint;
  const chairs = state.world.objects
    .filter(
      (o) =>
        o.kind.startsWith('chair') &&
        o.y === table.y &&
        (o.x === table.x - 1 || o.x === table.x + width),
    )
    .sort(
      (a, b) =>
        Math.abs((a.x + 0.5) * tileSizePx - state.player.x) -
        Math.abs((b.x + 0.5) * tileSizePx - state.player.x),
    );
  for (const chair of chairs) {
    if (sitOn(state.player, chair, tileSizePx, state.villagers)) {
      state.cottageTea = { table, chair };
      return true;
    }
  }
  return false;
}

/** The tea is over once you get up. */
export function finishTea(state: GameState): void {
  if (state.cottageTea && !state.player.sitting) state.cottageTea = null;
}
