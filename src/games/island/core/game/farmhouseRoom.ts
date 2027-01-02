// Old Tom's farmhouse, when you walk in: when its door is open, Old Tom at the range whenever he is at home
// (out with his animals, everybody helps themselves), who has come to dinner, and your bowl.
import { createRng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  FARM_GUEST_GREETING,
  FARM_GUEST_GREETINGS,
  FARM_GUEST_RAIN,
  FARM_NOTE,
  potToday,
  stewHelped,
  stewServed,
  TOM_AT_WORK,
  TOM_IN_RAIN,
  TOM_LATE,
} from '../content/farmhouse';
import { createVillager, type Errand, type Outing, type Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import { createInnkeeperShift, innkeeperAt } from '../systems/innkeeper';
import { floorOf } from '../systems/roomWalk';
import type { Season } from '../systems/seasons';
import { FARM_TABLES, FARMHOUSE_MAP } from '../world/farmhouse';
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

type FarmhouseSettings = IslandConfig['farmhouse'];

export interface FarmhouseRoom extends TableService {
  /** Where a villager goes to come to dinner (null: no farmhouse on this island). */
  readonly visit: Errand | null;
  /** Old Tom as the island knows him: in here whenever he is at home. */
  readonly host: Villager | null;
}

const FARMHOUSE_SEED_SALT = 0xfa12;

export function createFarmhouseRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): FarmhouseRoom {
  const house = island.objects.find((o) => o.kind === 'farmhouse');
  const door = house && getDoorFrontTile(house);
  const host = (house && villagers.find((v) => v.role === 'rancher')) ?? null;
  const tile = config.map.tileSizePx;
  const body =
    host && room
      ? createVillager(host.id, host.look, FARM_TABLES.doormat, floorOf(room), tile, 'rancher')
      : null;
  if (body) body.hidden = true;
  const others = villagers.filter((v) => v !== host);
  return {
    visit: door ? { goal: door, facing: 'up', bench: null, goInside: true } : null,
    host,
    ...createTableService(
      body && createInnkeeperShift(body, config.farmhouse),
      body && room ? doublesOf(others, room, FARM_TABLES, 'dinner', tile) : [],
      FARM_TABLES,
      config.farmhouse,
      createRng(island.generationSeed ^ FARMHOUSE_SEED_SALT),
    ),
  };
}

/** Is the farmhouse's door open at this time? */
export const farmhouseOpen = (time: number, settings: FarmhouseSettings): boolean =>
  duringTimes(time, settings.open);

const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;
const isIn = (who: Villager, visit: Errand | null): boolean =>
  visit !== null && who.hidden && sameTile(who.indoorsAt ?? who.door, visit.goal);

/**
 * Dinner at Old Tom's on a dry day, when he comes in from the animals: two tablefuls by turns, one a
 * day. (A shower that begins meanwhile keeps them in.)
 */
export function farmCall(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  { dinners }: FarmhouseSettings,
): Outing | null {
  const { visit } = state.farmhouse;
  if (!visit || (raining && !isIn(villager, visit))) return null;
  const call = dinners[state.day % dinners.length]?.find(({ role }) => role === villager.role);
  return call && duringTimes(time, call.during) ? { activity: 'dinner', errand: visit } : null;
}

const ROOM = { mapId: FARMHOUSE_MAP, place: FARM_TABLES } as const;

/** Everyone in the room with you, when you are in the farmhouse. */
export const farmhousePeople = (state: GameState): Villager[] =>
  state.mapId === FARMHOUSE_MAP ? peopleAtTables(state.farmhouse) : [];

/** One step of the farmhouse: who comes and goes, Old Tom's cooking, and the bowls. */
export function stepFarmhouse(
  state: GameState,
  season: Season,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { visit, host } = state.farmhouse;
  const rules: TableRules = {
    ...ROOM,
    settings: config.farmhouse,
    staysIn: (resident) => isIn(resident, visit),
    hostIn: host !== null && isIn(host, visit),
    firstAfter: () => 0,
    served: (byHost) => (byHost ? stewServed(season) : stewHelped(season)),
  };
  stepTables(state, state.farmhouse, rules, stepSeconds, config);
}

/** How loud the talk in the room is (0..1). */
export const farmhouseVoices = (state: GameState): number =>
  state.mapId === FARMHOUSE_MAP ? voicesAt(state.farmhouse) : 0;

/**
 * What the farmhouse's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), the season's stew in the pot, Old Tom's note while he is out. Null for everything else.
 */
export function farmhousePages(
  state: GameState,
  object: WorldObject,
  time: number,
  season: Season,
  config: IslandConfig,
): readonly string[] | null {
  if (object.kind === 'farmhouse') return farmhouseOpen(time, config.farmhouse) ? [] : null;
  if (object.kind === 'farm_range') return [potToday(season)];
  const { shift } = state.farmhouse;
  return object.kind === 'farm_worktable' && (!shift || shift.body.hidden) ? FARM_NOTE : null;
}

/** Hello from Old Tom, or from a guest (undefined: neither, in here). */
export function farmhouseGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  config: IslandConfig,
): string | undefined {
  const { shift, guests } = state.farmhouse;
  if (shift && villager === shift.body) {
    if (!farmhouseOpen(time, config.farmhouse)) return TOM_LATE;
    return raining && shift.job === 'counter' ? TOM_IN_RAIN : TOM_AT_WORK[shift.job];
  }
  if (!guests.some((guest) => guest.body === villager)) return undefined;
  return raining ? FARM_GUEST_RAIN : (FARM_GUEST_GREETINGS[villager.role] ?? FARM_GUEST_GREETING);
}

/** Old Tom, if you can talk to him across this (the worktable, while he is behind it). */
export function behindWorktable(state: GameState, object: WorldObject): Villager | null {
  const { shift } = state.farmhouse;
  const there = object.kind === 'farm_worktable' && shift && !shift.body.hidden;
  return there && innkeeperAt(shift, 'counter') ? shift.body : null;
}
