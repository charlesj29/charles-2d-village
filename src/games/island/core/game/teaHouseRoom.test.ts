import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  HANA_AT_WORK,
  TEA_HOUSE_CLOSED,
  TEA_NOTE,
  teaPoured,
  teaServed,
} from '../content/teaHouse';
import { bumpsInto, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { TEA_HOUSE_MAP, TEA_TABLES } from '../world/teaHouse';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';
import { teaRoomPeople } from './teaHouseRoom';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEED = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const WET: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 1, stopChance: 0, rainingOnArrival: 1 },
};
const middle = (tile: number): number => (tile + 0.5) * TILE;
const DAY = DRY.dayNight.dayLengthSeconds;

function wait(state: GameState, seconds: number, config = DRY, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, config);
    each?.();
  }
}
function press(state: GameState, code: string, seconds = 0.05, config = DRY): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds, config);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}
function started(timeOfDay: number, config = DRY, day = 0, seed = SEED): GameState {
  const state = createGameState(generateValidWorld(seed), config);
  Object.assign(state, { timeOfDay, day, mapId: 'cottage' });
  return state;
}
function goIn(state: GameState, tile = { x: 7, y: 7 }): void {
  const room = state.maps.get(TEA_HOUSE_MAP);
  if (!room) throw new Error('no tea house');
  Object.assign(state, {
    world: room,
    mapId: TEA_HOUSE_MAP,
    returnPoint: state.teaRoom.visit?.goal,
  });
  Object.assign(state.player, { x: middle(tile.x), y: middle(tile.y), facing: 'up' });
}
const hanaOutside = (state: GameState): Villager => {
  if (!state.teaRoom.host) throw new Error('no Hana');
  return state.teaRoom.host;
};
const seated = (state: GameState): number =>
  state.teaRoom.guests.filter((guest) => guest.body.sitting).length;

function checkFloor(state: GameState): void {
  const people = teaRoomPeople(state).filter((body) => !body.sitting);
  for (const body of people) {
    const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
    expect(state.world.blocked[tile]).toBe(0);
    if (body.squeezing > 0) continue;
    const others = people.filter((other) => other !== body && other.squeezing <= 0);
    expect(bumpsInto(body, others, DRY.player)).toBe(false);
  }
}

describe("the tea house's door", () => {
  const atTheDoor = (timeOfDay: number): GameState => {
    const state = createGameState(generateValidWorld(SEED), DRY);
    Object.assign(state, { timeOfDay });
    const door = state.teaRoom.visit?.goal;
    if (!door) throw new Error('no tea house');
    Object.assign(state.player, { x: middle(door.x), y: middle(door.y), facing: 'up' });
    return state;
  };

  it('lets you walk in by day, and out again where you came from', () => {
    const state = atTheDoor(0.45);
    press(state, 'ArrowUp', 0.1);
    wait(state, 1);
    expect(state.mapId).toBe(TEA_HOUSE_MAP);
    press(state, 'ArrowDown', 1);
    wait(state, 1);
    expect(state.mapId).toBe(ISLAND_MAP);
  });

  it('is shut at night, and says so', () => {
    const state = atTheDoor(0.95);
    press(state, 'ArrowUp', 0.3);
    expect(state.mapId).toBe(ISLAND_MAP);
    press(state, 'Space');
    expect(state.dialog?.pages).toEqual([TEA_HOUSE_CLOSED]);
  });
});

describe('Hana', () => {
  it('is behind her counter before the afternoon, and talks to you across it', () => {
    const state = started(0.43);
    wait(state, 20);
    expect(hanaOutside(state).hidden).toBe(true);
    goIn(state, { x: 3, y: 5 });
    wait(state, 0.2);
    press(state, 'Space');
    expect(state.dialog?.pages.join()).toContain(HANA_AT_WORK.counter);
    expect(state.dialog?.from?.kind).toBe('villager');
  });

  it('comes out to the terrace for the afternoon, and leaves a note', () => {
    const state = started(0.55);
    wait(state, 0.06 * DAY);
    expect(hanaOutside(state)).toMatchObject({ hidden: false, activity: 'serve' });
    goIn(state, { x: 3, y: 5 });
    wait(state, 0.5);
    press(state, 'Space');
    expect(state.dialog?.pages).toEqual(TEA_NOTE);
  });

  it('walks in and out by the door while you are in there', () => {
    const state = started(0.5);
    wait(state, 0.06 * DAY);
    goIn(state, { x: 1, y: 8 });
    const shift = state.teaRoom.shift;
    if (!shift) throw new Error('no Hana in here');
    wait(state, 0.2);
    expect(shift.body.hidden).toBe(false);
    wait(state, 0.04 * DAY, DRY, () => {
      checkFloor(state);
    });
    expect(shift.body.hidden).toBe(true);
  });
});

describe('a cup of tea', () => {
  const sitDown = (state: GameState): void => {
    // (Onto the cushion on the left of the table to the left of the door.)
    goIn(state, { x: 2, y: 8 });
    wait(state, 0.1);
    press(state, 'Space');
    expect(state.player.sitting).not.toBeNull();
  };

  it('is brought by Hana when you sit down', () => {
    const state = started(0.43);
    wait(state, 0.06 * DAY);
    sitDown(state);
    wait(state, 15);
    expect(state.dialog?.pages).toEqual([teaServed('summer')]);
    expect(state.teaRoom.bowls[2]).toBeGreaterThan(0);
  });

  it('is poured by yourself while she is out', () => {
    const state = started(0.6);
    wait(state, 15);
    sitDown(state);
    wait(state, 5);
    expect(state.dialog?.pages).toEqual([teaPoured('summer')]);
  });
});

describe('who drops in', () => {
  it('has a pair in for a cup on a dry day, by turns, and everybody gets one', () => {
    const came: string[][] = [];
    for (const day of [0, 1]) {
      const state = started(0.43, DRY, day);
      wait(state, 1);
      goIn(state, { x: 13, y: 8 });
      const roles = new Set<string>();
      let cups = 0;
      wait(state, 0.14 * DAY, DRY, () => {
        checkFloor(state);
        for (const { body } of state.teaRoom.guests) if (body.sitting) roles.add(body.role);
        cups = Math.max(cups, state.teaRoom.bowls.filter((left) => left > 0).length);
      });
      expect(cups).toBeGreaterThan(0);
      came.push([...roles].sort());
    }
    expect(came).toEqual([
      ['grandmother', 'keeper'],
      ['gardener', 'owl'],
    ]);
  });

  it('has the afternoon tea in here when it rains, with Hana serving', () => {
    const state = started(0.6, WET);
    wait(state, 0.05 * DAY, WET);
    expect(hanaOutside(state).hidden).toBe(true);
    goIn(state, { x: 13, y: 8 });
    wait(state, 20, WET, () => {
      checkFloor(state);
    });
    expect(seated(state)).toBeGreaterThanOrEqual(2);
    expect(new Set(state.teaRoom.guests.map((guest) => guest.seat)).size).toBe(
      state.teaRoom.guests.length,
    );
    expect(state.teaRoom.bowls.filter((left) => left > 0).length).toBeGreaterThanOrEqual(2);
  });

  it('has it in here in winter too, off the snowy terrace', () => {
    const state = started(0.5);
    // (The first snow, on autumn's last afternoon: no campfire or festival then.)
    Object.assign(state, { day: 2, seasonStart: 'autumn' });
    let indoors = 0;
    wait(state, 0.21 * DAY, DRY, () => {
      const having = state.villagers.filter((v) => v.activity === 'tea');
      expect(having.some((v) => v.sitting)).toBe(false);
      expect(hanaOutside(state).activity).not.toBe('serve');
      indoors = Math.max(indoors, state.teaRoom.guests.length);
    });
    expect(indoors).toBeGreaterThan(0);
  });

  it('keeps its guests in their seats while you stand in the doorway, then they go', () => {
    const state = started(0.43);
    wait(state, 0.1 * DAY);
    goIn(state, { x: 7, y: 9 });
    wait(state, 1);
    expect(seated(state)).toBe(2);
    // (Time for them to be off.)
    state.timeOfDay = 0.56;
    wait(state, 5);
    expect(seated(state)).toBe(2);
    goIn(state, { x: 13, y: 7 });
    wait(state, 12);
    expect(state.teaRoom.guests).toEqual([]);
  });

  it('has everybody gone home from there by night', () => {
    const state = started(0.6, WET);
    wait(state, 0.3 * DAY, WET);
    goIn(state);
    wait(state, 1, WET);
    expect(state.teaRoom.guests).toEqual([]);
  });
});

it('has a free cushion for everyone who could come at once', () => {
  expect(TEA_TABLES.seats.length).toBeGreaterThanOrEqual(5);
});
