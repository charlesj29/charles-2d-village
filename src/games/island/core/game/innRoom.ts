// The inn you can walk into: when its door is open, who is in there (the villagers who have dropped
// in, and the innkeeper), and the bowls of soup, yours too.
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import {
  GUEST_GREETINGS,
  GUEST_RAIN_GREETING,
  INNKEEPER_AFTER_HOURS,
  INNKEEPER_AT_WORK,
  INNKEEPER_IN_RAIN,
  INN_THINGS,
  SOUP_IN_POT,
  SOUP_SERVED,
} from '../content/inn';
import {
  createVillager,
  INNKEEPER_LOOK,
  type Errand,
  type Outing,
  type Villager,
} from '../entities/villager';
import { belongsAtInn, innOpen, isRegular, type InnFacts } from '../systems/innEvening';
import { createInnkeeperShift, innkeeperAt, type InnkeeperShift } from '../systems/innkeeper';
import { floorOf } from '../systems/roomWalk';
import type { Season } from '../systems/seasons';
import { INN_DOORMAT, INN_MAP, INN_TABLES } from '../world/inn';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';
import {
  createTableService,
  doublesOf,
  peopleAtTables,
  stepTables,
  voicesAt,
  yourSeat,
  type TableRules,
  type TableService,
} from './tableService';

export interface InnRoom extends TableService {
  /** Where a villager goes to drop in (null: no inn on this island). */
  readonly visit: Errand | null;
}

const INN_SEED_SALT = 0x1f0c;
export function createInnRoom(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): InnRoom {
  const house = island.objects.find((o) => o.kind === 'inn');
  const door = house && getDoorFrontTile(house);
  const tile = config.map.tileSizePx;
  let shift: InnkeeperShift | null = null;
  if (house && room) {
    const body = createVillager(
      // (Nobody on the island has this id yet.)
      villagers.length,
      INNKEEPER_LOOK,
      INN_DOORMAT,
      floorOf(room),
      tile,
      'innkeeper',
    );
    shift = createInnkeeperShift(body, config.inn);
  }
  const regulars = villagers.filter(({ role }) => isRegular(role));
  return {
    visit: door ? { goal: door, facing: 'up', bench: null, goInside: true } : null,
    ...createTableService(
      shift,
      shift && room ? doublesOf(regulars, room, INN_TABLES, 'inn', tile) : [],
      INN_TABLES,
      config.inn,
      createRng(island.generationSeed ^ INN_SEED_SALT),
    ),
  };
}

/** Off to the inn, if that is where this villager belongs now. */
export function innOuting(
  state: GameState,
  villager: Villager,
  facts: InnFacts,
  config: IslandConfig,
): Outing | null {
  const { visit } = state.inn;
  return visit && belongsAtInn(villager, facts, config.inn)
    ? { activity: 'inn', errand: visit }
    : null;
}

const ROOM = { mapId: INN_MAP, place: INN_TABLES } as const;

/** Everyone in the room with you, when you are in the inn. */
export const innPeople = (state: GameState): Villager[] =>
  state.mapId === INN_MAP ? peopleAtTables(state.inn) : [];

/** One step of the inn: who comes and goes, the innkeeper's work, and the bowls. */
export function stepInn(
  state: GameState,
  season: Season,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const rules: TableRules = {
    ...ROOM,
    settings: config.inn,
    staysIn: (resident) => resident.hidden && resident.activity === 'inn',
    hostIn: true,
    // (The night owl came to play: soup can wait.)
    firstAfter: ({ role }) => (role === 'owl' ? config.inn.playSeconds : 0),
    served: () => SOUP_SERVED[season],
  };
  stepTables(state, state.inn, rules, stepSeconds, config);
}

/** Whoever plays the guitar in there: the night owl, but not over their soup. */
export function innMusician(state: GameState): Villager | null {
  const owl = state.inn.guests.find((guest) => guest.body.role === 'owl');
  if (state.mapId !== INN_MAP || !owl || owl.seat === null || !owl.body.sitting || owl.body.talking)
    return null;
  return (state.inn.bowls[owl.seat] ?? 0) > 0 || owl.hungryIn <= 0 ? null : owl.body;
}

/** How loud the talk in the room is (0..1), by how many sit there with you. */
export const innVoices = (state: GameState): number =>
  state.mapId === INN_MAP ? voicesAt(state.inn) : 0;

/** An evening at the inn, for the journal: you are sitting there with company. */
export function eveningAtInn(state: GameState, company: number, tileSizePx: number): boolean {
  if (yourSeat(state, ROOM, tileSizePx) === null) return false;
  return state.inn.guests.filter((guest) => guest.body.sitting).length >= company;
}

/**
 * What the inn's own things say now: nothing at the door while you can walk in (null: as usual,
 * locked), and the soup of the season in the pot. Null for everything else.
 */
export function innPages(
  object: WorldObject,
  time: number,
  season: Season,
  config: IslandConfig,
): readonly string[] | null {
  if (object.kind === 'inn') return innOpen(time, config.inn) ? [] : null;
  if (object.kind === 'inn_hearth') return [INN_THINGS.hearth, SOUP_IN_POT[season]];
  return null;
}

/** Hello from the innkeeper, or from a guest (undefined: neither, in here). */
export function innGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  raining: boolean,
  config: IslandConfig,
): string | undefined {
  const { shift, guests } = state.inn;
  if (villager === shift?.body) {
    if (!innOpen(time, config.inn)) return INNKEEPER_AFTER_HOURS;
    return raining && shift.job === 'counter' ? INNKEEPER_IN_RAIN : INNKEEPER_AT_WORK[shift.job];
  }
  if (!guests.some((guest) => guest.body === villager)) return undefined;
  return raining ? GUEST_RAIN_GREETING : GUEST_GREETINGS[villager.role];
}

/** The innkeeper, if you can talk to them across this (the counter, while they are behind it). */
export function behindBar(state: GameState, object: WorldObject): Villager | null {
  const { shift } = state.inn;
  return object.kind === 'inn_bar' && shift && innkeeperAt(shift, 'counter') ? shift.body : null;
}
