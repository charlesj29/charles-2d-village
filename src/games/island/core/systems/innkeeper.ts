// The innkeeper at work: behind the counter, over to stir the pot, and whenever somebody sits
// without a bowl in front of them, a ladle of soup, carried over and set down. Pure.
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { InnJob } from '../content/inn';
import type { Player } from '../entities/player';
import type { Villager } from '../entities/villager';
import { INN_COUNTER, INN_POT, INN_SEATS, type InnSpot } from '../world/inn';
import type { World } from '../world/world';
import { placeInRoom, walkInRoom } from './roomWalk';

type InnSettings = IslandConfig['inn'];

export interface InnkeeperShift {
  readonly body: Villager;
  job: InnJob;
  /** How much longer this job takes, once there (seconds). */
  secondsLeft: number;
  /** Whose soup is being ladled or carried (an index into `INN_SEATS`). */
  forSeat: number | null;
}

export function createInnkeeperShift(body: Villager, settings: InnSettings): InnkeeperShift {
  return { body, job: 'counter', secondsLeft: settings.workSeconds.counter, forSeat: null };
}

const spotOf = ({ job, forSeat }: InnkeeperShift): InnSpot => {
  if (job === 'counter') return INN_COUNTER;
  if (job === 'serve') return (forSeat === null ? null : INN_SEATS[forSeat]?.serve) ?? INN_COUNTER;
  return INN_POT;
};

/** At that job right now (not walking to it, nor talking to you). */
export const innkeeperAt = (shift: InnkeeperShift, job: InnJob): boolean =>
  shift.job === job && shift.body.atErrand && !shift.body.talking;

/** On the way over with a bowl in their hands. */
export const carriesSoup = (shift: InnkeeperShift): boolean => shift.job === 'serve';

function start(shift: InnkeeperShift, job: InnJob, settings: InnSettings): void {
  shift.job = job;
  shift.secondsLeft = settings.workSeconds[job];
  shift.body.atErrand = false;
  if (job === 'counter' || job === 'stir') shift.forSeat = null;
}

/** Nobody there to see it: behind the counter, the bowls bring themselves (see innRoom.ts). */
export function stepInnkeeperUnseen(
  shift: InnkeeperShift,
  settings: InnSettings,
  tileSizePx: number,
): void {
  const { body } = shift;
  start(shift, 'counter', settings);
  body.talking = false;
  body.bubble = null;
  placeInRoom(body, INN_COUNTER.tile, tileSizePx);
  body.facing = INN_COUNTER.facing;
  body.atErrand = true;
}

/**
 * One step of the work with the player in the room. `waiting`: the seats without a bowl, whose turn
 * is next first. Returns the seat a bowl has just been set down at (or null).
 */
export function stepInnkeeper(
  shift: InnkeeperShift,
  waiting: readonly number[],
  room: World,
  crowd: { readonly player: Player; readonly villagers: readonly Villager[] },
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
): number | null {
  const { body } = shift;
  const settings = config.inn;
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
  const { tile, facing } = spotOf(shift);
  body.speedFactor = config.inn.keeperPace;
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
