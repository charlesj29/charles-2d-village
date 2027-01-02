import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { isPoultry } from '../systems/animals';
import { loadBakedIsland } from '../world/bakedIsland';
import type { World } from '../world/world';
import { createGameState, stepGame } from './gameState';

const STEP = 1 / 60;
const CONFIG = {
  ...ISLAND_CONFIG,
  // (The test makes the weather: no dice.)
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, stopChance: 0, rainingOnArrival: 0 },
};

/** How far (tiles) each bird gets from where it stood when the rain stopped, within `seconds`. */
function roamsAfterRain(world: World, seconds: number): number[] {
  const state = createGameState(world, CONFIG);
  state.timeOfDay = 0.35;
  const run = (time: number, each: () => void = () => undefined): void => {
    for (let t = 0; t < time; t += STEP) {
      stepGame(state, STEP, CONFIG);
      each();
    }
  };
  run(5);
  state.weather.raining = true;
  run(40);
  state.weather.raining = false;
  run(15);
  const birds = state.animals.filter((a) => isPoultry(a.kind));
  const from = birds.map(({ x, y }) => ({ x, y }));
  const furthest = birds.map(() => 0);
  run(seconds, () => {
    birds.forEach((bird, i) => {
      const start = from[i] ?? bird;
      const tiles = Math.hypot(bird.x - start.x, bird.y - start.y) / CONFIG.map.tileSizePx;
      furthest[i] = Math.max(furthest[i] ?? 0, tiles);
    });
  });
  return furthest;
}

describe('the hens after a shower', () => {
  it.each(['real', 1, 7, 46, 99] as const)(
    'get about again, every one of them (island: %s)',
    (island) => {
      const world = island === 'real' ? loadBakedIsland() : generateValidWorld(island);
      // (Long enough for the chicks too: they stay by a hen that has not gone far yet.)
      for (const tiles of roamsAfterRain(world, 90)) expect(tiles).toBeGreaterThan(1);
    },
  );
});
