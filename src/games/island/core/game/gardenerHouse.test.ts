import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  GARDENER_ASLEEP,
  GARDENER_HELLO,
  LANTERNS_LIT,
  LANTERNS_OUT,
  NELL_AT_HOME_WORDS,
  POPPY_AT_HOME_WORDS,
  POT_IN_BLOOM,
  POT_STAGES,
  POT_WATERED,
  POT_WORDS,
} from '../content/gardenerHouse';
import { bumpsInto } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { GARDENER_HOUSE_MAP } from '../world/gardenerHouse';
import { createGameState, stepGame, type GameState } from './gameState';
import { gardenerGreeting, gardenerPeople, stepGardenerHouse } from './gardenerHouse';
import { ISLAND_MAP } from './mapTravel';
import { recallRooms, rememberRooms } from './visitMemory';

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
/** In their front room, with nobody home. */
function inside(timeOfDay = 0.4, seed = SEED): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  const room = state.maps.get(GARDENER_HOUSE_MAP);
  const { door } = state.gardenerHouse;
  if (!room || !door) throw new Error('no house of theirs');
  Object.assign(state, { timeOfDay, world: room, mapId: GARDENER_HOUSE_MAP, returnPoint: door });
  stand(state, 7, 8, 'up');
  return state;
}
function read(state: GameState): readonly string[] {
  press(state, 'Space');
  const pages = state.dialog?.pages ?? [];
  for (let i = 0; i < 20 && state.dialog; i++) press(state, 'Space');
  return pages;
}

describe("Poppy and Nell's door", () => {
  it('leads in by day, and is shut while they sleep', () => {
    for (const [time, map] of [
      [0.5, GARDENER_HOUSE_MAP],
      [0.97, ISLAND_MAP],
    ] as const) {
      const state = createGameState(generateValidWorld(SEED), DRY);
      state.timeOfDay = time;
      for (const villager of state.villagers) villager.hidden = true;
      const { door } = state.gardenerHouse;
      if (!door) throw new Error('no house of theirs');
      stand(state, door.x, door.y, 'up');
      press(state, 'ArrowUp', 0.1);
      wait(state, 1);
      expect(state.mapId).toBe(map);
      if (map === ISLAND_MAP) expect(read(state)).toEqual([GARDENER_ASLEEP]);
    }
  });

  it.each([1, 2, 3, 5, 7, 8, 12, 46, 99])(
    'is never the same door as the family’s (island %i)',
    (seed) => {
      const { gardenerHouse, familyHouse } = createGameState(generateValidWorld(seed), DRY);
      if (gardenerHouse.house) expect(gardenerHouse.house).not.toBe(familyHouse.house);
      else expect(gardenerHouse.people).toHaveLength(0);
    },
  );
});

it('has both of them pottering about at home, in nobody’s way', () => {
  const state = inside(0.915);
  // (Out of the doorway: nobody squeezes in past you.)
  stand(state, 13, 8, 'up');
  const { door, people } = state.gardenerHouse;
  for (const role of ['gardener', 'keeper', 'owl', 'mother']) {
    const who = state.villagers.find((v) => v.role === role);
    Object.assign(who ?? {}, { hidden: true, indoorsAt: door, pauseTime: 1e6, route: [] });
  }
  const words = new Set<string | undefined>();
  for (let i = 0; i < 70 / STEP; i++) {
    stepGardenerHouse(state, STEP, DRY);
    const here = gardenerPeople(state);
    for (const body of here) {
      const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
      expect(state.world.blocked[tile]).toBe(0);
      const others = here.filter((other) => other !== body && other.squeezing <= 0);
      if (body.squeezing <= 0) expect(bumpsInto(body, others, DRY.player)).toBe(false);
      if (people.some((p) => p.shift.body === body && p.isAtHome)) {
        words.add(gardenerGreeting(state, body, state.timeOfDay, DRY));
      }
    }
  }
  words.delete(GARDENER_HELLO);
  const all = [...Object.values(POPPY_AT_HOME_WORDS), ...Object.values(NELL_AT_HOME_WORDS)];
  expect(words).toEqual(new Set(all));
  expect(gardenerPeople(state)).toHaveLength(4);
});

describe('the pot that is yours', () => {
  it('comes on a little every night it has had its water, until it flowers', () => {
    const state = inside();
    const { pot } = state.gardenerHouse;
    for (let stage = 0; stage < POT_STAGES - 1; stage++) {
      stand(state, 10, 3, 'up');
      expect(read(state)).toEqual(POT_WORDS[stage]);
      expect(read(state)).toEqual(POT_WATERED);
      state.day += 1;
      wait(state, 0.1);
      expect(pot).toEqual({ stage: stage + 1, watered: false });
    }
    expect(read(state)).toEqual(POT_IN_BLOOM);
    state.day += 1;
    wait(state, 0.1);
    expect(pot.stage).toBe(POT_STAGES - 1);
  });

  it('waits for you if you forget it', () => {
    const state = inside();
    state.day += 3;
    wait(state, 0.1);
    expect(state.gardenerHouse.pot).toEqual({ stage: 0, watered: false });
  });

  it('is remembered, and does not grow for coming back in a minute', () => {
    const state = inside();
    stand(state, 10, 3, 'up');
    read(state);
    state.day += 1;
    wait(state, 0.1);
    read(state);
    const memory: unknown = JSON.parse(JSON.stringify(rememberRooms(state)));
    const comeBack = (day: number): GameState => {
      const later = createGameState(generateValidWorld(SEED), DRY);
      later.day = day;
      recallRooms(later, memory);
      wait(later, 0.1);
      return later;
    };
    expect(comeBack(state.day).gardenerHouse.pot).toEqual({ stage: 1, watered: true });
    expect(comeBack(state.day + 1).gardenerHouse.pot).toEqual({ stage: 2, watered: false });
  });

  it.each([null, 4, {}, { version: 1 }, { version: 1, pot: { stage: 'tall' } }, { version: 9 }])(
    'shrugs off a memory that makes no sense (%j)',
    (memory) => {
      const state = inside();
      recallRooms(state, memory);
      expect(state.gardenerHouse.pot).toEqual({ stage: 0, watered: false });
    },
  );
});

it('lights the lanterns at a touch, and puts them out at the next', () => {
  const state = inside();
  stand(state, 2, 6, 'up');
  expect(read(state)).toEqual([LANTERNS_LIT]);
  expect(state.gardenerHouse.lanternsLit).toBe(true);
  expect(read(state)).toEqual([LANTERNS_OUT]);
  expect(state.gardenerHouse.lanternsLit).toBe(false);
});

it('has the map say where three people are just now, others on another day', () => {
  const state = inside(0.45);
  stand(state, 4, 2, 'up');
  const [intro, ...pins] = read(state);
  expect(intro).toContain('map');
  expect(pins.length).toBeGreaterThan(0);
  expect(pins.length).toBeLessThanOrEqual(3);
  const names = (pages: readonly string[]): string => pages.map((p) => p.split(':')[0]).join();
  state.day += 1;
  expect(names(read(state).slice(1))).not.toBe(names(pins));
});
