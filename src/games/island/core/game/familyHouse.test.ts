import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  BRUNO_AT_HOME_WORDS,
  FAMILY_ASLEEP,
  FAMILY_HELLO,
  FAMILY_NOTE,
  ROSA_AT_HOME_WORDS,
  TOY_STEPS,
  toyBox,
} from '../content/familyHouse';
import { bumpsInto, type Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { FAMILY_HOUSE_MAP } from '../world/familyHouse';
import { OBJECT_REGISTRY } from '../world/objects';
import {
  familyGreeting,
  familyPeople,
  kidIsHome,
  stepFamilyHouse,
  strummedGuitar,
} from './familyHouse';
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
  wait(state, 0.05);
}
function started(timeOfDay: number, day = 0, seed = SEED): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { timeOfDay, day, mapId: 'cottage' });
  return state;
}
function stand(state: GameState, x: number, y: number, facing: string): void {
  const at = { x: middle(x), y: middle(y) };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing });
  wait(state, 0.05);
}
function goIn(state: GameState): void {
  const room = state.maps.get(FAMILY_HOUSE_MAP);
  const { door } = state.familyHouse;
  if (!room || !door) throw new Error('no family house');
  Object.assign(state, { world: room, mapId: FAMILY_HOUSE_MAP, returnPoint: door });
  stand(state, 7, 8, 'up');
}
/** Reads what is in front to its last message. */
function read(state: GameState): readonly string[] {
  press(state, 'Space');
  const pages = state.dialog?.pages ?? [];
  for (let i = 0; i < 20 && state.dialog; i++) press(state, 'Space');
  return pages;
}
const byRole = (state: GameState, role: Villager['role']): Villager => {
  const found = state.villagers.find((v) => v.role === role);
  if (!found) throw new Error(`no ${role}`);
  return found;
};
/** An evening with everybody who lives there in, and Nell, who dropped by: only their house goes on. */
function keepIn(state: GameState): void {
  state.timeOfDay = 0.915;
  const indoorsAt = state.familyHouse.door;
  for (const role of ['mother', 'father', 'owl', 'keeper'] as const) {
    Object.assign(byRole(state, role), { hidden: true, indoorsAt, pauseTime: 1e6, route: [] });
  }
}

describe("the family's door", () => {
  const atTheDoor = (timeOfDay: number): GameState => {
    const state = createGameState(generateValidWorld(SEED), DRY);
    Object.assign(state, { timeOfDay });
    for (const villager of state.villagers) villager.hidden = true;
    const { door } = state.familyHouse;
    if (!door) throw new Error('no family house');
    stand(state, door.x, door.y, 'up');
    press(state, 'ArrowUp', 0.1);
    wait(state, 1);
    return state;
  };

  it('leads in by day, and is shut while they sleep', () => {
    expect(atTheDoor(0.5).mapId).toBe(FAMILY_HOUSE_MAP);
    const late = atTheDoor(0.97);
    expect(late.mapId).toBe(ISLAND_MAP);
    press(late, 'Space');
    expect(late.dialog?.pages).toEqual([FAMILY_ASLEEP]);
  });

  it.each([46, 7, 99])('is there on a generated island too (island %i)', (seed) => {
    const { house } = started(0.5, 0, seed).familyHouse;
    expect(house && OBJECT_REGISTRY[house.kind].interior).toBeUndefined();
    expect(house?.kind).toMatch(/^house_/);
  });

  it.each([2, 3, 5])('leaves the bakery a bakery where they live over it (island %i)', (seed) => {
    const state = started(0.5, 0, seed);
    expect(state.familyHouse.house).toBeNull();
    wait(state, 1);
    expect(kidIsHome(state)).toBe(false);
  });
});

describe('the family at home', () => {
  it('has Rosa, Bruno and the kid in of an evening', () => {
    const state = started(0.85, 1);
    const seen = new Set<string>();
    wait(state, (0.935 - state.timeOfDay) * DAY, () => {
      for (const { resident, shift } of state.familyHouse.people) {
        if (!shift.body.hidden) seen.add(resident.role);
      }
    });
    expect([...seen]).toEqual(expect.arrayContaining(['mother', 'father']));
    expect(kidIsHome(state)).toBe(true);
  });

  it('goes from job to job without walking through furniture or each other', () => {
    const state = started(0.915);
    goIn(state);
    // (Out of the doorway: nobody squeezes in past you.)
    stand(state, 13, 8, 'up');
    keepIn(state);
    const words = new Set<string | undefined>();
    for (let i = 0; i < 60 / STEP; i++) {
      stepFamilyHouse(state, STEP, DRY);
      const people = familyPeople(state);
      for (const body of people) {
        const tile = toIndex(state.world, Math.floor(body.x / TILE), Math.floor(body.y / TILE));
        expect(state.world.blocked[tile]).toBe(0);
        const others = people.filter((other) => other !== body && other.squeezing <= 0);
        if (body.squeezing <= 0) expect(bumpsInto(body, others, DRY.player)).toBe(false);
        if (body.role === 'mother' || body.role === 'father') {
          words.add(familyGreeting(state, body, state.timeOfDay, DRY));
        }
      }
    }
    words.delete(FAMILY_HELLO);
    const all = [...Object.values(ROSA_AT_HOME_WORDS), ...Object.values(BRUNO_AT_HOME_WORDS)];
    expect(words.size).toBe(all.length);
    // (Finn and Nell each have a place of their own to stand.)
    const guests = familyPeople(state).filter(({ role }) => role === 'owl' || role === 'keeper');
    expect(new Set(guests.map(({ x, y }) => `${x},${y}`)).size).toBe(2);
  });

  it('leaves a note on the table while they are out', () => {
    const state = started(0.4);
    wait(state, 1);
    goIn(state);
    expect(familyPeople(state)).toHaveLength(0);
    stand(state, 6, 6, 'up');
    expect(read(state)).toEqual(FAMILY_NOTE);
  });
});

describe('the toy on the bench', () => {
  it('takes three goes, then stands on the toy box, and tomorrow there is another', () => {
    const state = started(0.4);
    wait(state, 0.1);
    goIn(state);
    const home = state.familyHouse;
    const [first] = [home.toy];
    for (let step = 0; step < TOY_STEPS; step++) {
      stand(state, 2, 3, 'up');
      expect(home.toySteps).toBe(step);
      read(state);
    }
    expect(home.toysMade).toEqual([first]);
    read(state);
    expect(home.toysMade).toHaveLength(1);
    stand(state, 2, 6, 'down');
    expect(read(state)).toEqual([toyBox(1)]);

    state.day += 1;
    wait(state, 0.1);
    expect(home.toySteps).toBe(0);
    expect(home.toy).not.toBe(first);
  });

  it('waits overnight when it is half done', () => {
    const state = started(0.4);
    const home = state.familyHouse;
    wait(state, 0.1);
    Object.assign(home, { toySteps: 1 });
    const { toy } = home;
    state.day += 1;
    wait(state, 0.1);
    expect(home).toMatchObject({ toy, toySteps: 1 });
  });
});

it('sounds the guitar for a while when you strum it', () => {
  const state = started(0.4);
  wait(state, 0.1);
  goIn(state);
  stand(state, 1, 5, 'up');
  expect(strummedGuitar(state)).toBeNull();
  read(state);
  expect(strummedGuitar(state)).not.toBeNull();
  wait(state, DRY.familyHouse.strumSeconds);
  expect(strummedGuitar(state)).toBeNull();
});
