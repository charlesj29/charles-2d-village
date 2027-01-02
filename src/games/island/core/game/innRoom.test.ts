import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { INN_CLOSED, INNKEEPER_AT_WORK, SOUP_SERVED } from '../content/inn';
import { bumpsInto, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { carriesSoup } from '../systems/innkeeper';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { INN_MAP, INN_SEATS } from '../world/inn';
import { createGameState, stepGame, type GameState } from './gameState';
import { innMusician, innPeople } from './innRoom';
import { fillAt } from './tableService';
import { ISLAND_MAP } from './mapTravel';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEED = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
/** One long shower, all day. */
const WET: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 1, stopChance: 0, rainingOnArrival: 1 },
};
const AFTERNOON = 0.7;
const middle = (tile: number): number => (tile + 0.5) * TILE;

function wait(state: GameState, seconds: number, config = DRY, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, config);
    each?.();
  }
}
function hold(state: GameState, code: string, seconds: number, config = DRY): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds, config);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}
function started(timeOfDay: number, config = DRY, day = 0): GameState {
  const state = createGameState(generateValidWorld(SEED), config);
  Object.assign(state, { timeOfDay, day, mapId: 'cottage' });
  return state;
}
/** Into the room (just inside the door, unless told otherwise). */
function goIn(state: GameState, tile = { x: 8, y: 9 }): void {
  const room = state.maps.get(INN_MAP);
  if (!room) throw new Error('no inn');
  Object.assign(state, { world: room, mapId: INN_MAP, returnPoint: state.inn.visit?.goal });
  Object.assign(state.player, { x: middle(tile.x), y: middle(tile.y), facing: 'up' });
}
const dropIns = (state: GameState): Villager[] =>
  state.villagers.filter((v) => v.hidden && v.activity === 'inn');

/** Nobody in the furniture, nor (while walking) on each other. */
function checkFloor(state: GameState): void {
  const people = innPeople(state).filter((body) => !body.sitting);
  for (const body of people) {
    const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
    expect(state.world.blocked[tile]).toBe(0);
    if (body.squeezing <= 0) {
      const others = people.filter((other) => other !== body && other.squeezing <= 0);
      expect(bumpsInto(body, others, DRY.player)).toBe(false);
    }
  }
}

describe("the inn's door", () => {
  const atTheDoor = (timeOfDay: number): GameState => {
    const state = createGameState(generateValidWorld(SEED), DRY);
    Object.assign(state, { timeOfDay });
    const door = state.inn.visit?.goal;
    if (!door) throw new Error('no inn');
    Object.assign(state.player, { x: middle(door.x), y: middle(door.y), facing: 'up' });
    return state;
  };

  it('lets you walk in from the morning until long after dark', () => {
    for (const time of [0.45, 0.95, 0.05]) {
      const state = atTheDoor(time);
      hold(state, 'ArrowUp', 0.1);
      wait(state, 1);
      expect(state.mapId).toBe(INN_MAP);
    }
  });

  it('is shut in the small hours and the early morning, and says so', () => {
    const state = atTheDoor(0.2);
    hold(state, 'ArrowUp', 0.3);
    expect(state.mapId).toBe(ISLAND_MAP);
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages).toEqual([INN_CLOSED]);
  });
});

describe('who drops in', () => {
  it('fills up in the rain, and the village goes home from there by the end of the night', () => {
    const state = started(AFTERNOON, WET);
    wait(state, 60, WET);
    expect(dropIns(state).length).toBeGreaterThanOrEqual(4);
    // (Past midnight, closing time.)
    wait(state, (1.12 - state.timeOfDay) * DRY.dayNight.dayLengthSeconds, WET);
    expect(dropIns(state)).toEqual([]);
    const abed = state.villagers.filter((v) => v.role !== 'owl');
    expect(abed.every((v) => v.hidden)).toBe(true);
  });

  it('is full on music night, the owl among them, and only fills up later when a party is on', () => {
    // (Autumn's last evening: nothing on out of doors. The one before it is the festival.)
    const count = (day: number): GameState => {
      const state = started(0.72, DRY, day);
      state.newYear = false;
      wait(state, (0.9 - 0.72) * DRY.dayNight.dayLengthSeconds);
      return state;
    };
    const roles = dropIns(count(5)).map((v) => v.role);
    expect(roles).toContain('owl');
    expect(roles.length).toBeGreaterThanOrEqual(3);
    expect(dropIns(count(4))).toEqual([]);
  });

  it('has a few late guests on a dry evening, and the rest at home', () => {
    const roles = new Set<string>();
    for (let day = 0; day < 5; day++) {
      const state = started(0.88, DRY, day);
      wait(state, 0.08 * DRY.dayNight.dayLengthSeconds);
      const guests = dropIns(state).filter((v) => v.role !== 'owl');
      expect(guests.length).toBeLessThanOrEqual(DRY.inn.lateGuests);
      guests.forEach((v) => roles.add(v.role));
    }
    expect(roles.size).toBeGreaterThanOrEqual(3);
  });
});

describe('an evening in there', () => {
  it('has the guests come in by the door, sit down, and get their soup, never through the furniture', () => {
    const state = started(AFTERNOON, WET);
    wait(state, 1, WET);
    goIn(state, { x: 1, y: 9 });
    let carried = false;
    let most = 0;
    let bowls = 0;
    wait(state, 75, WET, () => {
      checkFloor(state);
      const seated = state.inn.guests.filter((guest) => guest.body.sitting);
      expect(new Set(seated.map((guest) => guest.seat)).size).toBe(seated.length);
      most = Math.max(most, seated.length);
      bowls = Math.max(bowls, state.inn.bowls.filter((left) => left > 0).length);
      if (state.inn.shift && carriesSoup(state.inn.shift)) carried = true;
    });
    expect(most).toBeGreaterThanOrEqual(4);
    expect(carried).toBe(true);
    expect(bowls).toBeGreaterThanOrEqual(3);
  });

  it('brings you a bowl once you sit down, and says what is in it', () => {
    const state = started(0.5);
    wait(state, 1);
    const seat = INN_SEATS[0];
    if (!seat) throw new Error('no seat');
    goIn(state, { x: seat.chair.x, y: seat.chair.y + 1 });
    wait(state, 0.1);
    hold(state, 'Space', 0.05);
    expect(state.player.sitting).not.toBeNull();
    let seconds = 0;
    while (!state.dialog && seconds < 40) {
      wait(state, 1);
      seconds += 1;
    }
    expect(Object.values(SOUP_SERVED)).toContain(state.dialog?.pages[0]);
    expect(fillAt(state.inn, 0, DRY.inn)).toBe('full');
    // Getting up again: nobody brings another to an empty chair.
    hold(state, 'Space', 0.05);
    hold(state, 'Space', 0.05);
    expect(state.player.sitting).toBeNull();
    wait(state, DRY.inn.bowlSeconds + 30);
    expect(fillAt(state.inn, 0, DRY.inn)).toBeNull();
  });

  it('has the guests already sitting when you walk in, and off home at closing time', () => {
    const state = started(AFTERNOON, WET);
    wait(state, 60, WET);
    goIn(state);
    wait(state, STEP, WET);
    expect(state.inn.guests.filter((guest) => guest.body.sitting).length).toBeGreaterThanOrEqual(4);
    Object.assign(state, { timeOfDay: 0.99 });
    Object.assign(state.player, { x: middle(1), y: middle(9) });
    wait(state, 40, WET, () => {
      checkFloor(state);
    });
    expect(state.inn.guests.length).toBeLessThanOrEqual(1);
  });

  it('has the night owl play before the soup, and not while there is a bowl', () => {
    const state = started(AFTERNOON + 0.05, WET);
    wait(state, 60, WET);
    let played = false;
    goIn(state);
    wait(state, 60, WET, () => {
      const owl = innMusician(state);
      if (!owl) return;
      played = true;
      const seat = state.inn.guests.find((guest) => guest.body === owl)?.seat ?? -1;
      expect(fillAt(state.inn, seat, DRY.inn)).toBeNull();
    });
    expect(played).toBe(true);
  });

  it('says hello from the innkeeper', () => {
    const state = started(0.5);
    wait(state, 1);
    goIn(state, { x: 14, y: 5 });
    wait(state, 0.2);
    hold(state, 'Space', 0.05);
    expect(state.dialog?.pages[0]).toContain(INNKEEPER_AT_WORK.counter);
  });
});
