import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  BRAM_AT_HOME_WORDS,
  BRAM_HELLO,
  CABIN_ASLEEP,
  CARVINGS,
  carvingOf,
  KETTLE_SINGS,
  LOG_ON,
} from '../content/bramsCabin';
import { bumpsInto } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { BRAMS_CABIN_MAP } from '../world/bramsCabin';
import { cabinGreeting, cabinPeople, stepBramsCabin } from './bramsCabin';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEED = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const middle = (tile: number): number => (tile + 0.5) * TILE;

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
}
function press(state: GameState, code: string, seconds = 0.05): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, 0.05);
}
function stand(state: GameState, x: number, y: number, facing: string): void {
  const at = { x: middle(x), y: middle(y) };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing });
  wait(state, 0.05);
}
function inside(timeOfDay = 0.4): GameState {
  const state = createGameState(generateValidWorld(SEED), DRY);
  const room = state.maps.get(BRAMS_CABIN_MAP);
  const { door } = state.bramsCabin;
  if (!room || !door) throw new Error('no cabin');
  Object.assign(state, { timeOfDay, world: room, mapId: BRAMS_CABIN_MAP, returnPoint: door });
  stand(state, 6, 7, 'up');
  return state;
}
function read(state: GameState): readonly string[] {
  press(state, 'Space');
  const pages = state.dialog?.pages ?? [];
  for (let i = 0; i < 20 && state.dialog; i++) press(state, 'Space');
  return pages;
}

describe("Bram's door", () => {
  it.each([SEED, 2, 46])('leads in by day, and is shut at night (island %i)', (seed) => {
    for (const [time, map] of [
      [0.5, BRAMS_CABIN_MAP],
      [0.97, ISLAND_MAP],
    ] as const) {
      const state = createGameState(generateValidWorld(seed), DRY);
      state.timeOfDay = time;
      for (const villager of state.villagers) villager.hidden = true;
      const { door } = state.bramsCabin;
      if (!door) throw new Error('no cabin');
      stand(state, door.x, door.y, 'up');
      press(state, 'ArrowUp', 0.1);
      wait(state, 1);
      expect(state.mapId).toBe(map);
      if (map === ISLAND_MAP) expect(read(state)).toEqual([CABIN_ASLEEP]);
    }
  });
});

it('has Bram at every one of their jobs of an evening, and room for company', () => {
  const state = inside(0.915);
  stand(state, 11, 7, 'up');
  for (const role of ['lumberjack', 'keeper', 'father']) {
    const who = state.villagers.find((v) => v.role === role);
    const indoorsAt = state.bramsCabin.door;
    Object.assign(who ?? {}, { hidden: true, indoorsAt, pauseTime: 1e6, route: [] });
  }
  const words = new Set<string | undefined>();
  for (let i = 0; i < 70 / STEP; i++) {
    stepBramsCabin(state, STEP, DRY);
    const here = cabinPeople(state);
    for (const body of here) {
      const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
      expect(state.world.blocked[tile]).toBe(0);
      const others = here.filter((other) => other !== body && other.squeezing <= 0);
      if (body.squeezing <= 0) expect(bumpsInto(body, others, DRY.player)).toBe(false);
      if (body.role === 'lumberjack') words.add(cabinGreeting(state, body, state.timeOfDay, DRY));
    }
  }
  words.delete(BRAM_HELLO);
  expect(words).toEqual(new Set(Object.values(BRAM_AT_HOME_WORDS)));
  expect(cabinPeople(state)).toHaveLength(3);
});

it('blazes for a while with another log on, and the kettle sings meanwhile', () => {
  const state = inside();
  stand(state, 6, 3, 'up');
  expect(read(state)).toEqual(LOG_ON);
  expect(state.bramsCabin.blazing).toBeGreaterThan(0);
  expect(read(state)).toEqual(KETTLE_SINGS);
  wait(state, DRY.bramsCabin.blazeSeconds);
  expect(state.bramsCabin.blazing).toBe(0);
  expect(read(state)).toEqual(LOG_ON);
});

it('has another animal on the bench every day, until everybody has been', () => {
  const state = inside();
  const seen = new Set<string>();
  for (const animal of CARVINGS) {
    expect(carvingOf(state.day)).toBe(animal);
    stand(state, 3, 7, 'up');
    const pages = read(state).join(' ');
    expect(pages).toContain(animal);
    seen.add(pages);
    state.day += 1;
  }
  expect(seen.size).toBe(CARVINGS.length);
  expect(carvingOf(state.day)).toBe(CARVINGS[0]);
});
