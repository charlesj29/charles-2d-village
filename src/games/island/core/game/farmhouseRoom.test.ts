import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  FARM_NOTE,
  FARMHOUSE_CLOSED,
  stewHelped,
  stewServed,
  TOM_AT_WORK,
} from '../content/farmhouse';
import { bumpsInto, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { FARM_TABLES, FARMHOUSE_MAP } from '../world/farmhouse';
import { farmhousePeople } from './farmhouseRoom';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEED = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const DAY = DRY.dayNight.dayLengthSeconds;
const middle = (tile: number): number => (tile + 0.5) * TILE;
const FAMILY = ['father', 'grandmother', 'mother'];
const LATE_RISERS = ['gardener', 'owl'];

function wait(state: GameState, seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}
function press(state: GameState, code: string, seconds = 0.05): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}
function started(timeOfDay: number, day = 0, seed = SEED): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { timeOfDay, day, mapId: 'cottage' });
  return state;
}
function goIn(state: GameState, tile = { x: 13, y: 7 }): void {
  const room = state.maps.get(FARMHOUSE_MAP);
  if (!room) throw new Error('no farmhouse');
  Object.assign(state, {
    world: room,
    mapId: FARMHOUSE_MAP,
    returnPoint: state.farmhouse.visit?.goal,
  });
  Object.assign(state.player, { x: middle(tile.x), y: middle(tile.y), facing: 'up' });
}
const tomOutside = (state: GameState): Villager => {
  if (!state.farmhouse.host) throw new Error('no Old Tom');
  return state.farmhouse.host;
};

function checkFloor(state: GameState): void {
  const people = farmhousePeople(state).filter((body) => !body.sitting);
  for (const body of people) {
    const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
    expect(state.world.blocked[tile]).toBe(0);
    if (body.squeezing > 0) continue;
    const others = people.filter((other) => other !== body && other.squeezing <= 0);
    expect(bumpsInto(body, others, DRY.player)).toBe(false);
  }
}

describe("the farmhouse's door", () => {
  const atTheDoor = (timeOfDay: number): GameState => {
    const state = createGameState(generateValidWorld(SEED), DRY);
    Object.assign(state, { timeOfDay });
    const door = state.farmhouse.visit?.goal;
    if (!door) throw new Error('no farmhouse');
    Object.assign(state.player, { x: middle(door.x), y: middle(door.y), facing: 'up' });
    return state;
  };

  it('lets you walk in by day, and out again where you came from', () => {
    const state = atTheDoor(0.4);
    press(state, 'ArrowUp', 0.1);
    wait(state, 1);
    expect(state.mapId).toBe(FARMHOUSE_MAP);
    press(state, 'ArrowDown', 1);
    wait(state, 1);
    expect(state.mapId).toBe(ISLAND_MAP);
  });

  it('is shut at night, and says so', () => {
    const state = atTheDoor(0.97);
    press(state, 'ArrowUp', 0.3);
    expect(state.mapId).toBe(ISLAND_MAP);
    press(state, 'Space');
    expect(state.dialog?.pages).toEqual([FARMHOUSE_CLOSED]);
  });
});

describe('Old Tom', () => {
  it('leaves a note while he is out with the animals', () => {
    const state = started(0.43);
    wait(state, 5);
    goIn(state, { x: 3, y: 5 });
    wait(state, 0.2);
    press(state, 'Space');
    expect(state.dialog?.pages).toEqual(FARM_NOTE);
  });

  it('is in to cook at midday, and talks to you across the worktable', () => {
    const state = started(0.45);
    wait(state, 0.115 * DAY);
    expect(tomOutside(state)).toMatchObject({ hidden: true, activity: 'cook' });
    goIn(state, { x: 3, y: 5 });
    let said = '';
    for (let tries = 0; tries < 20 && !said; tries++) {
      press(state, 'Space');
      const line = state.dialog?.pages.join() ?? '';
      if (Object.values(TOM_AT_WORK).some((hello) => line.includes(hello))) said = line;
      state.dialog = null;
      wait(state, 1);
    }
    expect(said).not.toBe('');
  });

  it('goes back to his animals, and shuts the hen house in the evening as ever', () => {
    const state = started(0.5);
    wait(state, 0.13 * DAY);
    expect(tomOutside(state).hidden).toBe(false);
    wait(state, 0.35 * DAY);
    expect(state.farm.open).toBe(false);
  });
});

describe('a bowl of stew', () => {
  it.each([
    ['is brought by Old Tom when you sit down', 0.45, 0.115, stewServed('summer')],
    ['is yours to fill while he is out', 0.43, 0.01, stewHelped('summer')],
  ])('%s', (_, from, after, words) => {
    const state = started(from);
    wait(state, after * DAY);
    // (Onto the stool nearest the plant.)
    goIn(state, { x: 10, y: 8 });
    wait(state, 0.1);
    press(state, 'Space');
    expect(state.player.sitting).not.toBeNull();
    let read = '';
    wait(state, 25, () => {
      read ||= state.dialog?.pages.join() ?? '';
    });
    expect(read).toBe(words);
  });
});

describe('who comes to dinner', () => {
  it.each([SEED, 46, 7])('has two tablefuls by turns, and everybody fed (seed %i)', (seed) => {
    const came = [0, 1].map((day) => {
      const state = started(0.44, day, seed);
      wait(state, 1);
      wait(state, 0.05 * DAY);
      goIn(state);
      const seated = new Set<string>();
      const fed = new Set<string>();
      wait(state, 0.15 * DAY, () => {
        checkFloor(state);
        for (const { body, seat } of state.farmhouse.guests) {
          if (!body.sitting || seat === null) continue;
          seated.add(body.role);
          if ((state.farmhouse.bowls[seat] ?? 0) > 0) fed.add(body.role);
        }
      });
      expect([...fed].sort()).toEqual([...seated].sort());
      return [...seated].sort();
    });
    expect(came).toEqual([LATE_RISERS, FAMILY]);
  });

  it('is off while everybody eats out: the spring picnic', () => {
    const state = started(0.48, 1);
    Object.assign(state, { seasonStart: 'spring' });
    let picnicking = false;
    wait(state, 0.1 * DAY, () => {
      picnicking ||= state.villagers.some((v) => v.activity === 'picnic');
      expect(state.villagers.some((v) => v.activity === 'dinner')).toBe(false);
    });
    expect(picnicking).toBe(true);
  });

  it('has them all home or out again by the afternoon', () => {
    const state = started(0.5, 1);
    wait(state, 0.2 * DAY);
    expect(state.farmhouse.guests).toEqual([]);
    expect(state.villagers.some((v) => v.activity === 'dinner')).toBe(false);
  });
});

it('has a free seat for you with a full table', () => {
  expect(FARM_TABLES.seats.length).toBeGreaterThan(FAMILY.length);
});
