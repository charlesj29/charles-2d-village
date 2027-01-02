// Whoever serves the tables at work (the innkeeper with soup, the tea house's host with tea): behind the
// counter, over to see to the pot, and whenever somebody sits without a bowl in front of them, one is
// filled, carried over and set down. Pure.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { InnJob } from '../content/inn';
import type { Player } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { RoomSpot, TableRoom } from '../world/tableRoom';
import type { World } from '../world/world';
import { placeInRoom, walkInRoom } from './roomWalk';

export type ServingSettings = Pick<
  IslandConfig['inn'],
  | 'keeperPace'
  | 'workSeconds'
  | 'bowlSeconds'
  | 'againAfterSeconds'
  | 'chatEverySeconds'
  | 'chatSeconds'
>;

export interface InnkeeperShift {
  readonly body: Villager;
  job: InnJob;
  /** How much longer this job takes, once there (seconds). */
  secondsLeft: number;
  /** Whose soup is being ladled or carried (an index into the room's seats). */
  forSeat: number | null;
}

export function createInnkeeperShift(body: Villager, settings: ServingSettings): InnkeeperShift {
  return { body, job: 'counter', secondsLeft: settings.workSeconds.counter, forSeat: null };
}

const spotOf = ({ job, forSeat }: InnkeeperShift, place: TableRoom): RoomSpot => {
  if (job === 'counter') return place.counter;
  if (job === 'serve')
    return (forSeat === null ? null : place.seats[forSeat]?.serve) ?? place.counter;
  return place.pot;
};

/** At that job right now (not walking to it, nor talking to you). */
export const innkeeperAt = (shift: InnkeeperShift, job: InnJob): boolean =>
  shift.job === job && shift.body.atErrand && !shift.body.talking;

/** On the way over with a bowl in their hands. */
export const carriesSoup = (shift: InnkeeperShift): boolean => shift.job === 'serve';

function start(shift: InnkeeperShift, job: InnJob, settings: ServingSettings): void {
  shift.job = job;
  shift.secondsLeft = settings.workSeconds[job];
  shift.body.atErrand = false;
  if (job === 'counter' || job === 'stir') shift.forSeat = null;
}

/** Nobody there to see it: behind the counter, the bowls bring themselves (see innRoom.ts). */
export function stepInnkeeperUnseen(
  shift: InnkeeperShift,
  place: TableRoom,
  settings: ServingSettings,
  tileSizePx: number,
): void {
  const { body } = shift;
  start(shift, 'counter', settings);
  body.talking = false;
  body.bubble = null;
  placeInRoom(body, place.counter.tile, tileSizePx);
  body.facing = place.counter.facing;
  body.atErrand = true;
}

/**
 * One step of the work with the player in the room. `waiting`: the seats without a bowl, whose turn
 * is next first. Returns the seat a bowl has just been set down at (or null).
 */
export function stepInnkeeper(
  shift: InnkeeperShift,
  waiting: readonly number[],
  place: TableRoom,
  room: World,
  crowd: { readonly player: Player; readonly villagers: readonly Villager[] },
  rng: Rng,
  stepSeconds: number,
  settings: ServingSettings,
  config: IslandConfig,
): number | null {
  const { body } = shift;
  const next = waiting[0];
  if ((shift.job === 'counter' || shift.job === 'stir') && next !== undefined && !body.talking) {
    start(shift, 'ladle', settings);
    shift.forSeat = next;
  } else if (shift.job === 'serve' && !waiting.includes(shift.forSeat ?? -1)) {
    // They have gone: the soup goes to whoever waits next, or back.
    if (next === undefined) start(shift, 'counter', settings);
    else {
      shift.forSeat = next;
      body.atErrand = false;
    }
    body.route = [];
  }
  const { tile, facing } = spotOf(shift, place);
  body.speedFactor = settings.keeperPace;
  const there = walkInRoom(body, { goal: tile, facing }, room, crowd, rng, stepSeconds, config);
  if (!there || body.talking) return null;
  shift.secondsLeft -= stepSeconds;
  if (shift.secondsLeft > 0) return null;
  const { job, forSeat } = shift;
  if (job === 'ladle') start(shift, 'serve', settings);
  else if (job === 'serve') {
    start(shift, 'counter', settings);
    return forSeat;
  } else start(shift, job === 'counter' ? 'stir' : 'counter', settings);
  return null;
}
