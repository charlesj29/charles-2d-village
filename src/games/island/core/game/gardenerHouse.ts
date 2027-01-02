// Poppy and Nell's house, when you walk in: which house that is on this island, the two of them at home
// whenever they are, the pot that is yours to water, the lanterns you can light, and the map of who is where.
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { WHERE_NOW, type NeighbourlyRole } from '../content/favours';
import {
  GARDENER_ASLEEP,
  GARDENER_GUEST,
  GARDENER_HELLO,
  GARDENER_LATE,
  gardenerThings,
  LANTERNS_LIT,
  LANTERNS_OUT,
  lostBox,
  mapWords,
  NELL_AT_HOME_WORDS,
  POPPY_AT_HOME_WORDS,
  POT_IN_BLOOM,
  POT_STAGES,
  POT_WATERED,
  POT_WORDS,
} from '../content/gardenerHouse';
import { firstName } from '../content/speakers';
import type { Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import { stationOf } from '../systems/roomShift';
import {
  GARDENER_GUEST_SPOTS,
  GARDENER_HOUSE_MAP,
  NELL_AT_HOME,
  POPPY_AT_HOME,
  type GardenerJob,
} from '../world/gardenerHouse';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import { landmarkNear, whereIs } from './favourWay';
import type { GameState } from './gameState';
import {
  createHousemates,
  houseOf,
  livesAt,
  peopleAtHome,
  stepHousemates,
  type Household,
} from './housemates';

/** The pot that is yours: how far it has come (0..`POT_STAGES` - 1), and whether it has had its water today. */
export interface YourPot {
  stage: number;
  watered: boolean;
}

export interface GardenerHouse extends Household<GardenerJob> {
  /** Poppy's house (null: somebody else's house already, or none). */
  readonly house: WorldObject | null;
  /** Nell lives there too (if not, she only keeps her things there). */
  readonly nellLivesHere: boolean;
  readonly pot: YourPot;
  /** The day the pot last had its night. */
  day: number;
  /** The lanterns on the bench are burning. */
  lanternsLit: boolean;
}

const GARDENER_SEED_SALT = 0x9a4d;
const IN_BLOOM = POT_STAGES - 1;

export function createGardenerHouse(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  /** The family's house, if they have one: with somebody to stay, it is still theirs. */
  familyHouse: WorldObject | null,
  config: IslandConfig,
): GardenerHouse {
  const byRole = (role: Villager['role']): Villager | undefined =>
    villagers.find((v) => v.role === role);
  const home = houseOf(island, byRole('gardener'));
  const house = home === familyHouse ? null : home;
  const door = house && getDoorFrontTile(house);
  const keeper = byRole('keeper');
  const nellLivesHere = keeper !== undefined && livesAt(keeper, door);
  const people = house
    ? createHousemates(
        room,
        villagers,
        ({ role }) =>
          role === 'gardener'
            ? POPPY_AT_HOME
            : role === 'keeper' && nellLivesHere
              ? NELL_AT_HOME
              : null,
        GARDENER_GUEST_SPOTS,
        config,
      )
    : [];
  return {
    house,
    door,
    people,
    rng: createRng(island.generationSeed ^ GARDENER_SEED_SALT),
    nellLivesHere,
    pot: { stage: 0, watered: false },
    day: 0,
    lanternsLit: false,
  };
}

export const gardenerHouseOpen = (time: number, settings: IslandConfig['gardenerHouse']): boolean =>
  duringTimes(time, settings.open);

export const gardenerPeople = (state: GameState): Villager[] =>
  peopleAtHome(state, state.gardenerHouse, GARDENER_HOUSE_MAP);

/** A night over the pot: if it had its water, it has come on by morning. */
export function potOvernight(pot: YourPot): void {
  if (pot.watered && pot.stage < IN_BLOOM) pot.stage += 1;
  pot.watered = false;
}

/** One step: who is in and what they are at; and each morning, the pot. */
export function stepGardenerHouse(
  state: GameState,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const home = state.gardenerHouse;
  if (home.day !== state.day) {
    potOvernight(home.pot);
    home.day = state.day;
  }
  const { workSeconds } = config.gardenerHouse;
  const room = { mapId: GARDENER_HOUSE_MAP, guestSpots: GARDENER_GUEST_SPOTS, workSeconds };
  stepHousemates(state, home, room, stepSeconds, config);
}

function potWords({ stage, watered }: YourPot): readonly string[] {
  if (stage >= IN_BLOOM) return POT_IN_BLOOM;
  return watered ? POT_WATERED : (POT_WORDS[stage] ?? POT_WATERED);
}

/** Everybody whose pin may be looked up, in the order the days go through them. */
// prettier-ignore
const PINS: readonly NeighbourlyRole[] = [
  'rancher', 'teaHost', 'owl', 'postman', 'grandmother', 'lumberjack', 'baker', 'mother', 'father',
];
const PINS_READ = 3;

/** Where a few of them are just now, as Nell's pins have it (whoever can't be placed is left out). */
function pins(state: GameState, config: IslandConfig): { name: string; where: string }[] {
  const found: { name: string; where: string }[] = [];
  for (let i = 0; i < PINS.length && found.length < PINS_READ; i++) {
    const role = PINS[(state.day * PINS_READ + i) % PINS.length];
    if (!role) continue;
    const { tile, place } = whereIs(state, role, config);
    const where = place
      ? WHERE_NOW[place]
      : tile && landmarkNear(state, tile, config.favours.landmarkTiles);
    if (where) found.push({ name: firstName(role), where });
  }
  return found;
}

/** What their things say now (null: as usual, or not theirs). */
export function gardenerPages(
  state: GameState,
  object: WorldObject,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  const home = state.gardenerHouse;
  if (object === home.house) {
    return gardenerHouseOpen(time, config.gardenerHouse) ? [] : [GARDENER_ASLEEP];
  }
  const things = gardenerThings(home.nellLivesHere);
  switch (object.kind) {
    case 'your_pot':
      return potWords(home.pot);
    case 'lantern_bench':
      return [home.lanternsLit ? LANTERNS_OUT : LANTERNS_LIT];
    case 'lost_box':
      return lostBox(state.day);
    case 'village_map':
      return mapWords(pins(state, config));
    case 'broom_rack':
      return [things.brooms];
    case 'neat_bed':
      return [things.bed];
    default:
      return null;
  }
}

/** You've just used something in there: the pot has its water, the lanterns are lit or out. */
export function afterTending(state: GameState, object: WorldObject): void {
  const home = state.gardenerHouse;
  if (object.kind === 'lantern_bench') home.lanternsLit = !home.lanternsLit;
  if (object.kind === 'your_pot' && home.pot.stage < IN_BLOOM) home.pot.watered = true;
}

/** Hello from whoever is in there (undefined: somebody else, somewhere else). */
export function gardenerGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  const mate = state.gardenerHouse.people.find(({ shift }) => shift.body === villager);
  if (!mate) return undefined;
  if (!mate.isAtHome) return GARDENER_GUEST;
  if (!gardenerHouseOpen(time, config.gardenerHouse)) return GARDENER_LATE;
  const { job } = stationOf(mate.shift, mate.place);
  const words = villager.role === 'gardener' ? POPPY_AT_HOME_WORDS : NELL_AT_HOME_WORDS;
  return words[job] ?? GARDENER_HELLO;
}
