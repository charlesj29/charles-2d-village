// The kid's family's house, when you walk in: which house that is on this island, Rosa and Bruno at home
// whenever they are (and whoever else lives there or has dropped in), the kid at the crayons, the toy on
// Bruno's bench that you can help with, and the guitar.
import { createRng, type Rng } from '@/shared/engine/random';
import type { TilePoint } from '@/shared/engine/grid';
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
import { createVillager, type Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import {
  stationOf,
  stepShift,
  stepShiftUnseen,
  type RoomShift,
  type Workplace,
} from '../systems/roomShift';
import { floorOf } from '../systems/roomWalk';
import {
  BRUNO_AT_HOME,
  FAMILY_GUEST_SPOTS,
  FAMILY_HOUSE_MAP,
  ROSA_AT_HOME,
  type FamilyJob,
} from '../world/familyHouse';
import { OBJECT_REGISTRY } from '../world/objects';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';

/** Somebody who may be in there: as the island knows them, and as they are in the room. */
export interface Housemate {
  readonly resident: Villager;
  readonly shift: RoomShift;
  /** Where they go in there (friends who drop in take a free spot as they come). */
  place: Workplace<FamilyJob>;
}

export interface FamilyHouse {
  /** Their house (null: none on this island, or they live over the bakery). */
  readonly house: WorldObject | null;
  readonly door: TilePoint | null;
  readonly people: readonly Housemate[];
  readonly rng: Rng;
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
const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

/** The toy of a day. */
const toyOf = (day: number): Toy => TOYS[day % TOYS.length] ?? 'duck';

export function createFamilyHouse(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): FamilyHouse {
  const mother = villagers.find((v) => v.role === 'mother');
  const home = mother && island.objects.find((o) => isHomeOf(o, mother.door));
  // (Over the bakery there is no room of their own to walk into: the shop is downstairs.)
  const house = home && OBJECT_REGISTRY[home.kind].interior === undefined ? home : null;
  const floor = room && house ? floorOf(room) : null;
  const tile = config.map.tileSizePx;
  const people = floor
    ? villagers.map((resident): Housemate => {
        const { id, look, role } = resident;
        const place =
          role === 'mother' ? ROSA_AT_HOME : role === 'father' ? BRUNO_AT_HOME : firstSpot();
        const body = createVillager(id, look, place.doormat, floor, tile, role);
        body.hidden = true;
        return { resident, place, shift: { body, station: 0, secondsLeft: 0 } };
      })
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

function isHomeOf(object: WorldObject, doorstep: TilePoint): boolean {
  return Boolean(OBJECT_REGISTRY[object.kind].door) && sameTile(getDoorFrontTile(object), doorstep);
}

function firstSpot(): Workplace<FamilyJob> {
  const [first] = FAMILY_GUEST_SPOTS;
  if (!first) throw new Error('Nowhere for a guest to stand');
  return first;
}

/** Is their door open at this time? */
export const familyHouseOpen = (time: number, settings: IslandConfig['familyHouse']): boolean =>
  duringTimes(time, settings.open);

const isParent = ({ role }: Villager): boolean => role === 'mother' || role === 'father';

/** Everyone in the room with you, when you are in there. */
export const familyPeople = (state: GameState): Villager[] =>
  state.mapId === FAMILY_HOUSE_MAP
    ? state.familyHouse.people.flatMap(({ shift }) => (shift.body.hidden ? [] : [shift.body]))
    : [];

/** The kid is at home, over the crayons (island day or not: they live here). */
export const kidIsHome = (state: GameState): boolean =>
  state.familyHouse.house !== null && state.playmates?.kid.hidden === true;

/** A friend who comes in takes a spot nobody else has. */
function takeSpot(mate: Housemate, others: readonly Housemate[]): void {
  const taken = new Set(others.filter((o) => !o.shift.body.hidden).map((o) => o.place));
  mate.place = FAMILY_GUEST_SPOTS.find((spot) => !taken.has(spot)) ?? mate.place;
}

/** One step: who is in, what they are at, the toy of the day, the guitar dying away. */
export function stepFamilyHouse(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const home = state.familyHouse;
  const { door, people, rng } = home;
  if (!door) return;
  home.strumming = Math.max(0, home.strumming - stepSeconds);
  if (home.toyDay !== state.day) {
    // (One left half done waits; a finished one makes way for the next.)
    if (home.toySteps >= TOY_STEPS || home.toySteps === 0) {
      Object.assign(home, { toy: toyOf(state.day), toySteps: 0 });
    }
    home.toyDay = state.day;
  }
  const { workSeconds } = config.familyHouse;
  const isHere = state.mapId === FAMILY_HOUSE_MAP;
  for (const mate of people) {
    const { resident, shift } = mate;
    const isIn = resident.hidden && sameTile(resident.indoorsAt ?? resident.door, door);
    if (!isIn && shift.body.hidden) continue;
    if (shift.body.hidden && !isParent(resident)) takeSpot(mate, people);
    if (!isHere) {
      const { tileSizePx } = config.map;
      stepShiftUnseen(shift, mate.place, isIn, workSeconds, stepSeconds, tileSizePx);
      continue;
    }
    const others = people.flatMap((o) => (o === mate || o.shift.body.hidden ? [] : [o.shift.body]));
    const { world, player } = state;
    stepShift(shift, mate.place, isIn, workSeconds, world, player, rng, stepSeconds, config, {
      others,
    });
  }
}

const brunoAtHome = (home: FamilyHouse): boolean =>
  home.people.some(({ resident, shift }) => resident.role === 'father' && !shift.body.hidden);
const finnLivesHere = ({ people, door }: FamilyHouse): boolean =>
  door !== null &&
  people.some(({ resident }) => resident.role === 'owl' && sameTile(resident.door, door));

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
  if (!isParent(villager)) return FAMILY_GUEST;
  if (!familyHouseOpen(time, config.familyHouse)) return FAMILY_LATE;
  const { job } = stationOf(mate.shift, mate.place);
  const words = villager.role === 'mother' ? ROSA_AT_HOME_WORDS : BRUNO_AT_HOME_WORDS;
  return (job === 'visit' ? undefined : words[job]) ?? FAMILY_HELLO;
}
