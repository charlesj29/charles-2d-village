// The neighbours' rounds: from hedge to hedge, fence to fence, table to table, finishing at each before
// they go on to the next. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Errand, Villager } from '../entities/villager';
import { isRound, type NeighbourPlaces, type RoundActivity } from './neighbourPlaces';

type Settings = IslandConfig['neighbours'];

const far = (a: TilePoint, b: TilePoint): number => Math.hypot(a.x - b.x, a.y - b.y);

/** How far somebody is on their round. */
interface Round {
  readonly activity: RoundActivity;
  stop: number;
  /** Seconds at work there, and on the way there. */
  worked: number;
  walked: number;
}
/** By villager id. */
export type Rounds = Map<number, Round>;

const nearestStop = (stops: readonly Errand[], from: TilePoint): number =>
  stops.reduce((best, stop, i) => {
    const now = stops[best];
    return now && far(stop.goal, from) < far(now.goal, from) ? i : best;
  }, 0);

/**
 * One step of a neighbour's round: the stop they are at or on the way to (null: not on one, or nothing
 * to go round). They begin at the nearest and finish at each before they go on to the next; one they
 * can't get to is left.
 */
export function stepRound(
  rounds: Rounds,
  places: NeighbourPlaces | null,
  villager: Pick<Villager, 'id' | 'activity' | 'atErrand' | 'errand' | 'x' | 'y'>,
  stepSeconds: number,
  settings: Settings,
  tileSizePx: number,
  /** A friend is on their way over: they don't go on without them. */
  waiting = false,
): Errand | null {
  const { activity } = villager;
  if (!places || !isRound(activity)) {
    rounds.delete(villager.id);
    return null;
  }
  const stops = places[activity];
  if (stops.length === 0) return null;
  let round = rounds.get(villager.id);
  if (round?.activity !== activity) {
    const at = { x: villager.x / tileSizePx - 0.5, y: villager.y / tileSizePx - 0.5 };
    round = { activity, stop: nearestStop(stops, at), worked: 0, walked: 0 };
    rounds.set(villager.id, round);
  }
  const here = villager.atErrand && villager.errand === stops[round.stop];
  if (here) round.worked += stepSeconds;
  else round.walked += stepSeconds;
  const done = round.worked >= settings.workSeconds && !waiting;
  if (done || round.walked >= settings.giveUpSeconds) {
    Object.assign(round, { stop: (round.stop + 1) % stops.length, worked: 0, walked: 0 });
  }
  return stops[round.stop] ?? null;
}
