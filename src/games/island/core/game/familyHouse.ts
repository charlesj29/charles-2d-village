// The kid's family's house, when you walk in: which house that is on this island, Rosa and Bruno at home
// whenever they are (and whoever else lives there or has dropped in), the kid at the crayons, the toy on
// Bruno's bench that you can help with, and the guitar.
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import {
  BRUNO_AT_HOME_WORDS,
  CRAYONS,
  FAMILY_ASLEEP,
  FAMILY_GUEST,
  FAMILY_HELLO,
  FAMILY_LATE,
  FAMILY_NOTE,
  guitarWords,
  KID_DRAWING,
  rodWords,
  ROSA_AT_HOME_WORDS,
  TOY_STEPS,
  toyBox,
  TOYS,
  toyWords,
  type Toy,
} from '../content/familyHouse';
import type { Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import { stationOf } from '../systems/roomShift';
import {
  BRUNO_AT_HOME,
  FAMILY_GUEST_SPOTS,
  FAMILY_HOUSE_MAP,
  ROSA_AT_HOME,
  type FamilyJob,
} from '../world/familyHouse';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';
import {
  createHousemates,
  houseOf,
  livesAt,
  peopleAtHome,
  stepHousemates,
  type Household,
} from './housemates';

export interface FamilyHouse extends Household<FamilyJob> {
  /** Their house (null: none on this island, or they live over the bakery). */
  readonly house: WorldObject | null;
  /** Today's toy, and how far along it is (0..`TOY_STEPS`). */
  toy: Toy;
  toySteps: number;
  /** The day it was begun. */
  toyDay: number;
  /** Those you have helped make, on the toy box. */
  readonly toysMade: Toy[];
  /** The guitar sounds for this much longer (seconds). */
  strumming: number;
}

const FAMILY_SEED_SALT = 0xfa31;

/** The toy of a day. */
const toyOf = (day: number): Toy => TOYS[day % TOYS.length] ?? 'duck';

export function createFamilyHouse(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): FamilyHouse {
  const house = houseOf(
    island,
    villagers.find((v) => v.role === 'mother'),
  );
  const people = house
    ? createHousemates(
        room,
        villagers,
        ({ role }) => (role === 'mother' ? ROSA_AT_HOME : role === 'father' ? BRUNO_AT_HOME : null),
        FAMILY_GUEST_SPOTS,
        config,
      )
    : [];
  return {
    house,
    door: house && getDoorFrontTile(house),
    people,
    rng: createRng(island.generationSeed ^ FAMILY_SEED_SALT),
    toy: toyOf(0),
    toySteps: 0,
    toyDay: 0,
    toysMade: [],
    strumming: 0,
  };
}

/** Is their door open at this time? */
export const familyHouseOpen = (time: number, settings: IslandConfig['familyHouse']): boolean =>
  duringTimes(time, settings.open);

/** Everyone in the room with you, when you are in there. */
export const familyPeople = (state: GameState): Villager[] =>
  peopleAtHome(state, state.familyHouse, FAMILY_HOUSE_MAP);

/** The kid is at home, over the crayons (island day or not: they live here). */
export const kidIsHome = (state: GameState): boolean =>
  state.familyHouse.house !== null && state.playmates?.kid.hidden === true;

/** One step: who is in, what they are at, the toy of the day, the guitar dying away. */
export function stepFamilyHouse(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const home = state.familyHouse;
  if (!home.door) return;
  home.strumming = Math.max(0, home.strumming - stepSeconds);
  if (home.toyDay !== state.day) {
    // (One left half done waits; a finished one makes way for the next.)
    if (home.toySteps >= TOY_STEPS || home.toySteps === 0) {
      Object.assign(home, { toy: toyOf(state.day), toySteps: 0 });
    }
    home.toyDay = state.day;
  }
  const { workSeconds } = config.familyHouse;
  const room = { mapId: FAMILY_HOUSE_MAP, guestSpots: FAMILY_GUEST_SPOTS, workSeconds };
  stepHousemates(state, home, room, stepSeconds, config);
}

const brunoAtHome = (home: FamilyHouse): boolean =>
  home.people.some(({ resident, shift }) => resident.role === 'father' && !shift.body.hidden);
const finnLivesHere = ({ people, door }: FamilyHouse): boolean =>
  people.some(({ resident }) => resident.role === 'owl' && livesAt(resident, door));

/** What their things say now (null: as usual, or not theirs). */
export function familyPages(
  state: GameState,
  object: WorldObject,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  const home = state.familyHouse;
  if (object === home.house) {
    return familyHouseOpen(time, config.familyHouse) ? [] : [FAMILY_ASLEEP];
  }
  switch (object.kind) {
    case 'toy_bench':
      return toyWords(home.toy, home.toySteps, brunoAtHome(home));
    case 'toy_box':
      return [toyBox(home.toysMade.length)];
    case 'house_guitar':
      return guitarWords(finnLivesHere(home));
    case 'rod_stand':
      return [rodWords(finnLivesHere(home))];
    case 'drawing_table':
      return kidIsHome(state) ? [KID_DRAWING[state.day % KID_DRAWING.length] ?? ''] : CRAYONS;
    case 'family_table':
      return familyPeople(state).length === 0 ? FAMILY_NOTE : null;
    default:
      return null;
  }
}

/** You've just used something in there: the toy gets on, the guitar sounds. */
export function afterUsing(state: GameState, object: WorldObject, config: IslandConfig): void {
  const home = state.familyHouse;
  if (object.kind === 'house_guitar') home.strumming = config.familyHouse.strumSeconds;
  if (object.kind !== 'toy_bench' || home.toySteps >= TOY_STEPS) return;
  home.toySteps += 1;
  if (home.toySteps === TOY_STEPS) {
    home.toysMade.push(home.toy);
    // (There is room for so many on the lid: the oldest goes in the box.)
    if (home.toysMade.length > TOYS.length) home.toysMade.shift();
  }
}

/** Where the guitar stands, while it sounds (null: it doesn't): for the music and its notes. */
export function strummedGuitar(
  state: GameState,
): { readonly x: number; readonly y: number } | null {
  if (state.mapId !== FAMILY_HOUSE_MAP || state.familyHouse.strumming <= 0) return null;
  const { x, y } = state.player;
  return { x, y };
}

/** Hello from whoever is in there (undefined: somebody else, somewhere else). */
export function familyGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  const mate = state.familyHouse.people.find(({ shift }) => shift.body === villager);
  if (!mate) return undefined;
  if (!mate.isAtHome) return FAMILY_GUEST;
  if (!familyHouseOpen(time, config.familyHouse)) return FAMILY_LATE;
  const { job } = stationOf(mate.shift, mate.place);
  const words = villager.role === 'mother' ? ROSA_AT_HOME_WORDS : BRUNO_AT_HOME_WORDS;
  return (job === 'visit' ? undefined : words[job]) ?? FAMILY_HELLO;
}
