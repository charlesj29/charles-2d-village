// Bram's cabin, when you walk in: Bram at home whenever they are (and whoever has come by), a log on the
// stove and the kettle that sings for it, and the animal of the day on the bench.
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import {
  benchWords,
  BRAM_AT_HOME_WORDS,
  BRAM_HELLO,
  BRAM_LATE,
  CABIN_ASLEEP,
  CABIN_GUEST,
  KETTLE_SINGS,
  LOG_ON,
  shelfWords,
} from '../content/bramsCabin';
import type { Villager } from '../entities/villager';
import { duringTimes } from '../systems/dayNight';
import { stationOf } from '../systems/roomShift';
import {
  BRAM_AT_HOME,
  BRAMS_CABIN_MAP,
  CABIN_GUEST_SPOTS,
  type BramJob,
} from '../world/bramsCabin';
import { getDoorFrontTile, type World, type WorldObject } from '../world/world';
import type { GameState } from './gameState';
import { createHousemates, peopleAtHome, stepHousemates, type Household } from './housemates';

export interface BramsCabin extends Household<BramJob> {
  /** How much longer the log you put on burns high (seconds; 0: back to a glow). */
  blazing: number;
}

const CABIN_SEED_SALT = 0xb7a3;

export function createBramsCabin(
  island: World,
  room: World | undefined,
  villagers: readonly Villager[],
  config: IslandConfig,
): BramsCabin {
  const cabin = island.objects.find((o) => o.kind === 'woodcutter_cabin');
  const ownPlace = ({ role }: Villager): typeof BRAM_AT_HOME | null =>
    role === 'lumberjack' ? BRAM_AT_HOME : null;
  return {
    door: cabin ? getDoorFrontTile(cabin) : null,
    people: cabin ? createHousemates(room, villagers, ownPlace, CABIN_GUEST_SPOTS, config) : [],
    rng: createRng(island.generationSeed ^ CABIN_SEED_SALT),
    blazing: 0,
  };
}

export const bramsCabinOpen = (time: number, settings: IslandConfig['bramsCabin']): boolean =>
  duringTimes(time, settings.open);

export const cabinPeople = (state: GameState): Villager[] =>
  peopleAtHome(state, state.bramsCabin, BRAMS_CABIN_MAP);

export function stepBramsCabin(state: GameState, stepSeconds: number, config: IslandConfig): void {
  const cabin = state.bramsCabin;
  cabin.blazing = Math.max(0, cabin.blazing - stepSeconds);
  const { workSeconds } = config.bramsCabin;
  const room = { mapId: BRAMS_CABIN_MAP, guestSpots: CABIN_GUEST_SPOTS, workSeconds };
  stepHousemates(state, cabin, room, stepSeconds, config);
}

const bramIsIn = ({ people }: BramsCabin): boolean =>
  people.some(({ isAtHome, shift }) => isAtHome && !shift.body.hidden);

/** What the things in there say now (null: as usual, or not in there). */
export function cabinPages(
  state: GameState,
  object: WorldObject,
  time: number,
  config: IslandConfig,
): readonly string[] | null {
  const cabin = state.bramsCabin;
  switch (object.kind) {
    case 'woodcutter_cabin':
      return bramsCabinOpen(time, config.bramsCabin) ? [] : [CABIN_ASLEEP];
    case 'iron_stove':
      return cabin.blazing > 0 ? KETTLE_SINGS : LOG_ON;
    case 'carving_bench':
      return benchWords(state.day, bramIsIn(cabin));
    case 'carved_shelf':
      return shelfWords(state.day);
    default:
      return null;
  }
}

/** You've just used something in there: another log burns on the stove (your tea is poured off it). */
export function afterStoking(state: GameState, object: WorldObject, config: IslandConfig): void {
  if (object.kind !== 'iron_stove' || state.bramsCabin.blazing > 0) return;
  state.bramsCabin.blazing = config.bramsCabin.blazeSeconds;
}

/** Hello from whoever is in there (undefined: somebody else, somewhere else). */
export function cabinGreeting(
  state: GameState,
  villager: Villager,
  time: number,
  config: IslandConfig,
): string | undefined {
  const mate = state.bramsCabin.people.find(({ shift }) => shift.body === villager);
  if (!mate) return undefined;
  if (!mate.isAtHome) return CABIN_GUEST;
  if (!bramsCabinOpen(time, config.bramsCabin)) return BRAM_LATE;
  return BRAM_AT_HOME_WORDS[stationOf(mate.shift, mate.place).job] ?? BRAM_HELLO;
}
