import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { isGrazer, pastureField, type Animal, type AnimalKind } from './animals';
import type { PastureSpots } from './pastureChores';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The clock stands still and no shower comes by itself. */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: {
    ...ISLAND_CONFIG.weather,
    startChance: 0,
    rainingOnArrival: 0,
  },
};
const SEEDS = [46, 1, 2, 7, ISLAND_CONFIG.generation.authoringSeed];

function farmAt(seed: number, time: number): GameState {
  const state = createGameState(generateValidWorld(seed), STILL);
  Object.assign(state, { mapId: 'cottage', timeOfDay: time });
  return state;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

function tomOf(state: GameState): Villager {
  const tom = state.villagers.find((v) => v.role === 'rancher');
  if (!tom) throw new Error('no Old Tom');
  return tom;
}

function animal(state: GameState, kind: AnimalKind): Animal {
  const found = state.animals.find((a) => a.kind === kind);
  if (!found) throw new Error(`no ${kind}`);
  return found;
}

function spotsOf(state: GameState): PastureSpots {
  const spots = state.routinePlaces.pasture;
  if (!spots) throw new Error('no pasture');
  return spots;
}

const tileOf = (b: { x: number; y: number }): TilePoint => ({
  x: Math.floor(b.x / TILE),
  y: Math.floor(b.y / TILE),
});

const grazers = (state: GameState): Animal[] => state.animals.filter((a) => isGrazer(a.kind));

describe("Old Tom's chores in the pasture", () => {
  it.each(SEEDS)('brings hay, and all three come to the rack (seed %i)', (seed) => {
    const state = farmAt(seed, 0.43);
    let opened = false;
    for (let i = 0; i < 150; i++) {
      wait(state, 1);
      opened ||= state.pasture.gateOpen;
    }
    expect(opened).toBe(true);
    expect(tomOf(state).atErrand).toBe(true);
    expect(tileOf(tomOf(state))).toEqual(spotsOf(state).rack.tile);
    expect(state.pasture.haySeconds).toBeGreaterThan(0);
    const rack = new Set(pastureField(state.world, TILE)?.shelters ?? []);
    for (const a of grazers(state)) {
      const tile = tileOf(a);
      expect(rack.has(toIndex(state.world, tile.x, tile.y)), a.kind).toBe(true);
      expect(a.facing, a.kind).toBe('up');
    }
  });

  it.each(SEEDS)('milks the cow on his stool, then brushes the llama (seed %i)', (seed) => {
    const state = farmAt(seed, 0.49);
    wait(state, 150);
    expect(tomOf(state).sitting).not.toBeNull();
    expect(tileOf(tomOf(state))).toEqual(spotsOf(state).milk.tile);
    expect(tileOf(animal(state, 'cow'))).toEqual(spotsOf(state).cow.tile);
    state.timeOfDay = 0.64;
    wait(state, 60);
    expect(tomOf(state).sitting).toBeNull();
    expect(tileOf(tomOf(state))).toEqual(spotsOf(state).brush.tile);
    expect(tileOf(animal(state, 'llama'))).toEqual(spotsOf(state).llama.tile);
  });

  it.each(SEEDS)('lets himself out, and looks in from the gate at evening (seed %i)', (seed) => {
    const state = farmAt(seed, 0.64);
    // (Not the first day: its evening is the campfire's, and he is on his way there by then.)
    state.day = 1;
    wait(state, 150);
    state.timeOfDay = 0.69;
    wait(state, 120);
    expect(tileOf(tomOf(state))).toEqual(spotsOf(state).front.tile);
    expect(state.pasture.gateOpen).toBe(false);
  });

  it.each(SEEDS)(
    'milks and brushes at the shelter in the rain, then goes back (seed %i)',
    (seed) => {
      const state = farmAt(seed, 0.49);
      wait(state, 150);
      expect(state.pasture.tending).toBe('cow');
      Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
      // It leaves for the shelter: no stool, no pail, nobody sitting beside an empty place.
      for (let i = 0; i < 60; i++) {
        wait(state, 1);
        const cow = animal(state, 'cow');
        if (state.pasture.tending === null) expect(tomOf(state).sitting).toBeNull();
        else
          expect(Math.hypot(cow.x - tomOf(state).x, cow.y - tomOf(state).y)).toBeLessThan(2 * TILE);
      }
      const cover = new Set(pastureField(state.world, TILE)?.shelters ?? []);
      for (const a of grazers(state)) {
        const tile = tileOf(a);
        expect(cover.has(toIndex(state.world, tile.x, tile.y)), a.kind).toBe(true);
      }
      // He milks it there, in front of where it stands.
      expect(state.pasture.tending).toBe('cow');
      expect(tomOf(state).sitting).not.toBeNull();
      expect(tomOf(state).facing).toBe('up');
      const cow = tileOf(animal(state, 'cow'));
      expect(tileOf(tomOf(state))).toEqual({ x: cow.x, y: cow.y + 1 });
      // Then the llama.
      state.timeOfDay = 0.64;
      wait(state, 40);
      expect(state.pasture.tending).toBe('llama');
      const llama = tileOf(animal(state, 'llama'));
      expect(tileOf(tomOf(state))).toEqual({ x: llama.x, y: llama.y + 1 });
      // Dry again: back to the usual places.
      Object.assign(state.weather, { raining: false, intensity: 0, timeLeft: 1e9 });
      wait(state, 90);
      expect(state.pasture.tending).toBe('llama');
      expect(tileOf(tomOf(state))).toEqual(spotsOf(state).brush.tile);
    },
  );

  it.each([46, ISLAND_CONFIG.generation.authoringSeed])(
    'has the time for both on an ordinary day, dinner in between (seed %i)',
    (seed) => {
      const running = { ...STILL, dayNight: ISLAND_CONFIG.dayNight };
      const state = farmAt(seed, 0.37);
      state.day = 1;
      const seconds = { cow: 0, llama: 0 };
      while (state.timeOfDay < 0.69) {
        stepGame(state, STEP, running);
        if (state.pasture.tending) seconds[state.pasture.tending] += STEP;
      }
      expect(seconds.cow).toBeGreaterThan(8);
      expect(seconds.llama).toBeGreaterThan(5);
    },
  );

  it('only counts as brushing once the llama is there', () => {
    const state = farmAt(46, 0.64);
    let waited = false;
    for (let i = 0; i < 150 && state.pasture.tending === null; i++) {
      wait(state, 0.2);
      const llama = animal(state, 'llama');
      const here = tileOf(llama);
      const { tile } = spotsOf(state).llama;
      if (here.x !== tile.x || here.y !== tile.y) {
        waited = true;
        expect(state.pasture.tending).toBeNull();
      }
    }
    expect(waited).toBe(true);
    wait(state, 60);
    expect(state.pasture.tending).toBe('llama');
  });

  it('keeps the gate shut for everyone else, and the animals in', () => {
    const state = farmAt(46, 0.43);
    const { gate } = spotsOf(state);
    const i = toIndex(state.world, gate.x, gate.y);
    expect(state.world.blocked[i]).toBe(1);
    expect(state.ranchersIsland.blocked[i]).toBe(0);
    for (const v of state.villagers) expect(v.roam.has(i)).toBe(v.role === 'rancher');
    const field = new Set(pastureField(state.world, TILE)?.tiles ?? []);
    for (let s = 0; s < 90; s++) {
      wait(state, 1);
      for (const a of grazers(state)) {
        const tile = tileOf(a);
        expect(field.has(toIndex(state.world, tile.x, tile.y)), a.kind).toBe(true);
      }
    }
  });
});
