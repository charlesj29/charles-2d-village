// The tea house you can walk into: when its door is open, Hana behind her counter whenever she is indoors
// on the island (on the terrace, everybody pours their own), who has dropped in for a cup, and yours.
import { createRng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  HANA_AFTER_HOURS,
  HANA_AT_WORK,
  HANA_IN_RAIN,
  kettleToday,
  TEA_GUEST_GREETING,
  TEA_GUEST_GREETINGS,
  TEA_GUEST_RAIN,
  TEA_NOTE,
  teaPoured,
  teaServed,
} from '../content/teaHouse';
import { createVillager, type Errand, type Outing, type Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import { createInnkeeperShift, innkeeperAt } from '../systems/innkeeper';
import { floorOf } from '../systems/roomWalk';
import type { Season } from '../systems/seasons';
import { TEA_HOUSE_MAP, TEA_TABLES } from '../world/teaHouse';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';
import {
  createTableService,
  doublesOf,
  peopleAtTables,
  stepTables,
  voicesAt,
  type TableRules,
  type TableService,
} from './tableService';

type TeaRoomSettings = IslandConfig['teaHouse'];

export interface TeaRoom extends TableService {
  /** Where a villager goes to drop in (null: no tea house on this island). */
  readonly visit: Errand | null;
  /** Hana as the island knows her: in here whenever she is at home. */
  readonly host: Villager | null;
}

const TEA_SEED_SALT = 0x7ea5;

export function createTeaRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): TeaRoom {
  const house = island.objects.find((o) => o.kind === 'tea_house');
  const door = house && getDoorFrontTile(house);
  const host = (house && villagers.find((v) => v.role === 'teaHost')) ?? null;
  const tile = config.map.tileSizePx;
  const body =
    host && room
      ? createVillager(host.id, host.look, TEA_TABLES.doormat, floorOf(room), tile, 'teaHost')
      : null;
  if (body) body.hidden = true;
  const others = villagers.filter((v) => v !== host);
  return {
    visit: door ? { goal: door, facing: 'up', bench: null, goInside: true } : null,
    host,
    ...createTableService(
      body && createInnkeeperShift(body, config.teaHouse),
      body && room ? doublesOf(others, room, TEA_TABLES, 'tea', tile) : [],
      TEA_TABLES,
      config.teaHouse,
      createRng(island.generationSeed ^ TEA_SEED_SALT),
    ),
  };
}

/** Is the tea house's door open at this time? */
export const teaHouseOpen = (time: number, settings: TeaRoomSettings): boolean =>
  duringTimes(time, settings.open);

const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;
const isIn = (who: Villager, visit: Errand | null): boolean =>
  visit !== null && who.hidden && sameTile(who.indoorsAt ?? who.door, visit.goal);

/**
 * In for a cup on a dry day, before or after lunch: two by turns, one pair a day. (A shower that begins
 * meanwhile keeps them in.)
 */
export function teaCall(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  { callers }: TeaRoomSettings,
): Outing | null {
  const { visit } = state.teaRoom;
  if (!visit || (raining && !isIn(villager, visit))) return null;
  const call = callers[state.day % callers.length]?.find(({ role }) => role === villager.role);
  return call && duringTimes(time, call.during) ? { activity: 'tea', errand: visit } : null;
}

const ROOM = { mapId: TEA_HOUSE_MAP, place: TEA_TABLES } as const;

/** Everyone in the room with you, when you are in the tea house. */
export const teaRoomPeople = (state: GameState): Villager[] =>
  state.mapId === TEA_HOUSE_MAP ? peopleAtTables(state.teaRoom) : [];

/** One step of the tea house: who comes and goes, Hana's work, and the cups. */
export function stepTeaRoom(
  state: GameState,
  season: Season,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { visit, host } = state.teaRoom;
  const rules: TableRules = {
    ...ROOM,
    settings: config.teaHouse,
    staysIn: (resident) => isIn(resident, visit),
    hostIn: host !== null && isIn(host, visit),
    firstAfter: () => 0,
    served: (byHost) => (byHost ? teaServed(season) : teaPoured(season)),
  };
  stepTables(state, state.teaRoom, rules, stepSeconds, config);
}

/** How loud the talk in the room is (0..1). */
export const teaRoomVoices = (state: GameState): number =>
  state.mapId === TEA_HOUSE_MAP ? voicesAt(state.teaRoom) : 0;

/**
 * What the tea house's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), the season's tea on the stove, Hana's note while she is out. Null for everything else.
 */
export function teaRoomPages(
  state: GameState,
  object: WorldObject,
  time: number,
  season: Season,
  config: IslandConfig,
): readonly string[] | null {
  if (object.kind === 'tea_house') return teaHouseOpen(time, config.teaHouse) ? [] : null;
  if (object.kind === 'tea_stove') return [kettleToday(season)];
  const { shift } = state.teaRoom;
  return object.kind === 'tea_counter' && (!shift || shift.body.hidden) ? TEA_NOTE : null;
}

/** Hello from Hana, or from a guest (undefined: neither, in here). */
export function teaRoomGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  config: IslandConfig,
): string | undefined {
  const { shift, guests } = state.teaRoom;
  if (shift && villager === shift.body) {
    if (!teaHouseOpen(time, config.teaHouse)) return HANA_AFTER_HOURS;
    return raining && shift.job === 'counter' ? HANA_IN_RAIN : HANA_AT_WORK[shift.job];
  }
  if (!guests.some((guest) => guest.body === villager)) return undefined;
  return raining ? TEA_GUEST_RAIN : (TEA_GUEST_GREETINGS[villager.role] ?? TEA_GUEST_GREETING);
}

/** Hana, if you can talk to her across this (the counter, while she is behind it). */
export function behindTeaCounter(state: GameState, object: WorldObject): Villager | null {
  const { shift } = state.teaRoom;
  const there = object.kind === 'tea_counter' && shift && !shift.body.hidden;
  return there && innkeeperAt(shift, 'counter') ? shift.body : null;
}
