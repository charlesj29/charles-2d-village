// The doors of the houses: they swing open for whoever goes in or comes out and shut behind them, and it is
// known how many are at home behind each. Watched from outside (who has gone out of sight, who is back), so
// nobody's routine has to say so. A door goes by the tile before it.
import type { IslandConfig } from '../config';

/** Anybody who lives behind a door. */
export interface Resident {
  readonly x: number;
  readonly y: number;
  readonly hidden: boolean;
}

/** A resident just now: the tile before the door they are behind, or about to go in at (null: neither). */
export interface AtDoor {
  readonly who: Resident;
  readonly door: number | null;
}

/** Somebody on the way through a door. */
export interface Passage {
  readonly door: number;
  readonly way: 'in' | 'out';
  seconds: number;
}

export interface Doorways {
  /** The doors that stand open: for how long already, and for how much longer. */
  readonly open: Map<number, { since: number; left: number }>;
  readonly passing: Map<Resident, Passage>;
  /** How many are at home behind each door. */
  readonly inside: Map<number, number>;
  /** Which door each was behind at the last step (null: out and about; nobody yet before the first). */
  readonly behind: Map<Resident, number | null>;
}

type Settings = IslandConfig['homeLife'];

export const createDoorways = (): Doorways => ({
  open: new Map(),
  passing: new Map(),
  inside: new Map(),
  behind: new Map(),
});

/** Opens a door, or keeps it open. */
function holdOpen(doorways: Doorways, door: number, seconds: number): void {
  const open = doorways.open.get(door);
  if (open) open.left = Math.max(open.left, seconds);
  else doorways.open.set(door, { since: 0, left: seconds });
}

/**
 * One fixed step. `residents`: everybody with a door; `held`: a door somebody else holds open (you, going in
 * or coming out). `onOut`: called for whoever has just come out (they pause till they are through).
 */
export function stepDoorways(
  doorways: Doorways,
  residents: readonly AtDoor[],
  held: number | null,
  stepSeconds: number,
  settings: Settings,
  onOut: (who: Resident) => void = () => undefined,
): void {
  const { open, passing, inside, behind } = doorways;
  const stays = settings.throughSeconds + settings.ajarSeconds;
  for (const [door, state] of open) {
    state.since += stepSeconds;
    state.left -= stepSeconds;
    if (state.left <= 0) open.delete(door);
  }
  for (const [who, passage] of passing) {
    passage.seconds += stepSeconds;
    if (passage.seconds >= settings.throughSeconds) passing.delete(who);
  }
  inside.clear();
  for (const { who, door } of residents) {
    const was = behind.get(who);
    const now = who.hidden ? door : null;
    behind.set(who, now);
    if (now !== null) inside.set(now, (inside.get(now) ?? 0) + 1);
    // (Nearly at their door: it opens for them.)
    else if (door !== null) holdOpen(doorways, door, stays);
    const through = was === undefined || was === now ? null : (now ?? was);
    if (through === null) continue;
    const way = now === null ? 'out' : 'in';
    passing.set(who, { door: through, way, seconds: 0 });
    holdOpen(doorways, through, stays);
    if (way === 'out') onOut(who);
  }
  if (held !== null) holdOpen(doorways, held, stays);
}

/** How far a door is open: shut, on the way, or wide. */
export function doorShown(
  doorways: Doorways,
  door: number,
  settings: Pick<Settings, 'ajarSeconds'>,
): 'shut' | 'ajar' | 'open' {
  const state = doorways.open.get(door);
  if (!state) return 'shut';
  const swinging = state.since < settings.ajarSeconds || state.left < settings.ajarSeconds;
  return swinging ? 'ajar' : 'open';
}

/** How many are at home behind a door. */
export const atHome = (doorways: Doorways, door: number): number => doorways.inside.get(door) ?? 0;
