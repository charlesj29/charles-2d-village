import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { isGrazer, isPoultry } from '../systems/animals';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

function islandAt(seed: number, time: number): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { mapId: 'cottage', timeOfDay: time });
  return state;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
}

/** (Islands where Old Tom and his animals, or the cat and the sleeping puppy, used to jam for good.) */
const SEEDS = [1, 6, 9, 10, 14, 46];

describe('nobody is stuck for ever', () => {
  it.each(SEEDS)('when it starts to rain, every animal finds its shelter (seed %i)', (seed) => {
    const state = islandAt(seed, 0.45);
    wait(state, 10);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    wait(state, 45);
    for (const animal of state.animals) expect(animal.pose, animal.kind).toBe('huddle');
    // No two of the pasture's animals share a spot.
    const grazers = state.animals.filter((a) => isGrazer(a.kind));
    const spots = new Set(
      grazers.map((a) => `${String(Math.floor(a.x / 16))},${String(Math.floor(a.y / 16))}`),
    );
    expect(spots.size).toBe(grazers.length);
  });

  it.each(SEEDS)('at night, every animal is in bed (seed %i)', (seed) => {
    const state = islandAt(seed, 0.83);
    wait(state, 75);
    for (const animal of state.animals) {
      if (isPoultry(animal.kind)) expect(animal.hidden, animal.kind).toBe(true);
      else expect(animal.pose, animal.kind).toBe('sleep');
    }
  });
});
