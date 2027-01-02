// Somebody at work in a room of their own (the baker in the bakery, the postman in the post office):
// from one station to the next, a while at each, and round again. On the island they are simply indoors
// meanwhile; in here they have a body of their own that walks like every villager. Pure.
import type { TilePoint } from '@/shared/engine/grid';
import type { Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import type { Player } from '../entities/player';
import type { Villager } from '../entities/villager';
import type { RoomSpot } from '../world/tableRoom';
import type { World } from '../world/world';
import { comeAndGo, placeInRoom, walkInRoom } from './roomWalk';

export interface Station<Job extends string> extends RoomSpot {
  readonly job: Job;
}

/** Where the work is done: the round, in order, and the doormat they come and go by. */
export interface Workplace<Job extends string> {
  readonly doormat: TilePoint;
  readonly stations: readonly Station<Job>[];
}

export interface RoomShift {
  /** Whoever works in here (`hidden`: not in just now). */
  readonly body: Villager;
  /** Which station they are at, or on the way to. */
  station: number;
  /** How much longer that job takes, once there (seconds). */
  secondsLeft: number;
}

type WorkSeconds<Job extends string> = Readonly<Record<Job, number>>;

export function stationOf<Job extends string>(
  { station }: RoomShift,
  { stations }: Workplace<Job>,
): Station<Job> {
  const found = stations[station % stations.length];
  if (!found) throw new Error('Nowhere to work in here');
  return found;
}

/** In, and busy with a job right now (not walking to it, nor talking to you). */
export const workingAt = <Job extends string>(
  shift: RoomShift,
  place: Workplace<Job>,
  job: Job,
): boolean =>
  !shift.body.hidden &&
  shift.body.atErrand &&
  !shift.body.talking &&
  stationOf(shift, place).job === job;

function nextStation<Job extends string>(
  shift: RoomShift,
  place: Workplace<Job>,
  workSeconds: WorkSeconds<Job>,
): void {
  shift.station = (shift.station + 1) % place.stations.length;
  shift.secondsLeft = workSeconds[stationOf(shift, place).job];
  shift.body.atErrand = false;
}

/** Nobody there to see it: the work goes on, without the walking. */
export function stepShiftUnseen<Job extends string>(
  shift: RoomShift,
  place: Workplace<Job>,
  onDuty: boolean,
  workSeconds: WorkSeconds<Job>,
  stepSeconds: number,
  tileSizePx: number,
): void {
  const { body } = shift;
  Object.assign(body, { hidden: !onDuty, bubble: null, talking: false });
  if (!onDuty) return;
  shift.secondsLeft -= stepSeconds;
  if (shift.secondsLeft <= 0) nextStation(shift, place, workSeconds);
  const { tile, facing } = stationOf(shift, place);
  placeInRoom(body, tile, tileSizePx);
  Object.assign(body, { facing, atErrand: true });
}

/** What happens along the way, for whoever this is. */
export interface ShiftMoments<Job extends string> {
  /** They have just got there. */
  readonly arrive?: (job: Job) => void;
  /** One step of the job itself. */
  readonly work?: (job: Job) => void;
  /** Whoever else is in the room, to walk round. */
  readonly others?: readonly Villager[];
}

/** One fixed step while the player is in the room too. */
export function stepShift<Job extends string>(
  shift: RoomShift,
  place: Workplace<Job>,
  onDuty: boolean,
  workSeconds: WorkSeconds<Job>,
  room: World,
  player: Player,
  rng: Rng,
  stepSeconds: number,
  config: IslandConfig,
  moments: ShiftMoments<Job> = {},
): void {
  const { body } = shift;
  const crowd = { player, villagers: moments.others ?? [] };
  if (!comeAndGo(body, onDuty, place.doormat, room, crowd, rng, stepSeconds, config)) return;
  const { job, tile, facing } = stationOf(shift, place);
  const wasThere = body.atErrand;
  const there = walkInRoom(body, { goal: tile, facing }, room, crowd, rng, stepSeconds, config);
  if (!there || body.talking) return;
  if (!wasThere) moments.arrive?.(job);
  moments.work?.(job);
  shift.secondsLeft -= stepSeconds;
  if (shift.secondsLeft <= 0) nextStation(shift, place, workSeconds);
}
