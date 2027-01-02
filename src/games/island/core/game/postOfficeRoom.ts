// The post office you can walk into: when its door is open, Pip at work in there whenever the round is done
// (or the rain keeps everybody in), the bell on the counter, and what the shelves have to say.
import { createRng, type Rng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import {
  BELL_ALONE,
  BELL_ANSWERED,
  PIGEONHOLES,
  PIP_AFTER_HOURS,
  PIP_AT_WORK,
  routeMap,
} from '../content/postOffice';
import { createVillager, type Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import {
  stationOf,
  stepShift,
  stepShiftUnseen,
  workingAt,
  type RoomShift,
} from '../systems/roomShift';
import { floorOf } from '../systems/roomWalk';
import { POST_OFFICE_MAP, POST_WORK, type PostJob } from '../world/postOffice';
import type { World, WorldObject } from '../world/world';
import type { GameState } from './gameState';

export interface PostOfficeRoom {
  /** Pip's work in here (null: no post office on this island). */
  readonly shift: RoomShift | null;
  /** Pip as the island knows them. */
  readonly resident: Villager | null;
  readonly rng: Rng;
}

const POST_SEED_SALT = 0x9057;

export function createPostOfficeRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): PostOfficeRoom {
  const resident = villagers.find((v) => v.role === 'postman') ?? null;
  const rng = createRng(island.generationSeed ^ POST_SEED_SALT);
  if (!resident || !room) return { shift: null, resident, rng };
  const { id, look } = resident;
  const { tileSizePx } = config.map;
  const body = createVillager(id, look, POST_WORK.doormat, floorOf(room), tileSizePx, 'postman');
  body.hidden = true;
  const secondsLeft = config.postOffice.workSeconds.sort;
  return { shift: { body, station: 0, secondsLeft }, resident, rng };
}

/** Is the post office's door open at this time? */
export const postOfficeOpen = (time: number, settings: IslandConfig['postOffice']): boolean =>
  duringTimes(time, settings.open);

/** What Pip is doing, or on the way to do. */
export const postJob = (shift: RoomShift): PostJob => stationOf(shift, POST_WORK).job;

/** What Pip carries on the way: letters to their boxes, a parcel to the counter (null: nothing). */
export function pipCarries(shift: RoomShift): 'letters' | 'parcel' | null {
  if (shift.body.hidden || shift.body.atErrand) return null;
  const job = postJob(shift);
  return job === 'pigeonholes' ? 'letters' : job === 'counter' ? 'parcel' : null;
}

/** Everyone in the room with you (Pip, if in), when you are in the post office. */
export function postOfficePeople(state: GameState): Villager[] {
  const pip = state.postOffice.shift?.body;
  return state.mapId === POST_OFFICE_MAP && pip && !pip.hidden ? [pip] : [];
}

/** One step of Pip's work in here. */
export function stepPostOffice(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const { shift, resident, rng } = state.postOffice;
  if (!shift || !resident) return;
  const { workSeconds } = config.postOffice;
  const onDuty = resident.hidden && resident.indoorsAt === null;
  if (state.mapId !== POST_OFFICE_MAP) {
    stepShiftUnseen(shift, POST_WORK, onDuty, workSeconds, stepSeconds, config.map.tileSizePx);
    return;
  }
  const { world, player } = state;
  stepShift(shift, POST_WORK, onDuty, workSeconds, world, player, rng, stepSeconds, config, {
    arrive: (job) => {
      if (job !== 'pigeonholes') return;
      shift.body.bubble = { kind: 'letter', seconds: config.social.waveSeconds };
    },
  });
}

/**
 * What the post office's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), the bell on the counter, the pigeonhole of the day, the map of the round. Null for everything else.
 */
export function postOfficePages(
  state: GameState,
  object: WorldObject,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  const { shift } = state.postOffice;
  switch (object.kind) {
    case 'post_office':
      return postOfficeOpen(time, config.postOffice) ? [] : null;
    case 'post_counter':
      return shift && !shift.body.hidden ? BELL_ANSWERED : BELL_ALONE;
    case 'pigeonholes':
      return [PIGEONHOLES[state.day % PIGEONHOLES.length] ?? ''];
    case 'route_map':
      return state.post ? [routeMap(state.post.stops.length)] : null;
    default:
      return null;
  }
}

/** Pip's hello in here (undefined: this isn't Pip, in here). */
export function pipGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  const { shift } = state.postOffice;
  if (!shift || villager !== shift.body) return undefined;
  return postOfficeOpen(time, config.postOffice) ? PIP_AT_WORK[postJob(shift)] : PIP_AFTER_HOURS;
}

/** Pip, if you can talk across this (the counter or the sorting table, with Pip behind it). */
export function behindPostCounter(state: GameState, object: WorldObject): Villager | null {
  const { shift } = state.postOffice;
  if (!shift) return null;
  const job =
    object.kind === 'post_counter' ? 'counter' : object.kind === 'sorting_table' ? 'sort' : null;
  return job && workingAt(shift, POST_WORK, job) ? shift.body : null;
}
