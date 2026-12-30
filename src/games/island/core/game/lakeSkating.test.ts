import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';

const STEP = 1 / 60;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

// Grass on the left, a lake on the right.
const ROWS = [',,,,,,,,,,', ',,llllllll', ',,lLLLLLLl', ',,lLLLLLLl', ',,llllllll', ',,,,,,,,,,'];

/** Standing on the bank at (1, 2), the lake just to the right. */
function onTheBank(season: GameState['seasonStart']): GameState {
  const state = createGameState(makeTestWorld(ROWS), DRY);
  state.seasonStart = season;
  Object.assign(state.player, {
    x: 1.5 * TEST_TILE,
    y: 2.5 * TEST_TILE,
    previousX: 1.5 * TEST_TILE,
    previousY: 2.5 * TEST_TILE,
    facing: 'right',
  });
  stepGame(state, STEP, DRY);
  return state;
}

const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};

const tileX = (state: GameState): number => Math.floor(state.player.x / TEST_TILE);

describe('the frozen lake', () => {
  it('deep in winter you step out onto it and glide, coasting on after you let go', () => {
    const state = onTheBank('winter');
    expect(state.lakeIce.frozen).toBe(true);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    run(state, 0.8);
    expect(tileX(state)).toBeGreaterThanOrEqual(2);
    expect(state.player.skate).not.toBeNull();
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    const letGo = state.player.x;
    run(state, 0.3);
    expect(state.player.x).toBeGreaterThan(letGo + 2);
  });

  it('in summer it is water: you stay on the bank', () => {
    const state = onTheBank('summer');
    expect(state.lakeIce.frozen).toBe(false);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    run(state, 1);
    expect(tileX(state)).toBe(1);
    expect(state.player.skate).toBeNull();
  });

  it('thaws only once you are off it', () => {
    const state = onTheBank('winter');
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    run(state, 1);
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    run(state, 2);
    // Spring comes while you are out on the ice: it holds.
    state.seasonStart = 'summer';
    run(state, 0.5);
    expect(state.lakeIce.frozen).toBe(true);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowLeft');
    run(state, 4);
    expect(tileX(state)).toBeLessThan(2);
    expect(state.lakeIce.frozen).toBe(false);
    expect(state.player.skate).toBeNull();
  });

  it('a tap out on the ice takes you there, and you stop there', () => {
    const state = onTheBank('winter');
    const goal = { x: 6.5 * TEST_TILE, y: 2.5 * TEST_TILE };
    tapAt(state, goal, DRY);
    run(state, 5);
    // (Slowing to stop right there: no sliding on past it.)
    expect(Math.abs(state.player.x - goal.x)).toBeLessThan(1);
    expect(Math.abs(state.player.y - goal.y)).toBeLessThan(1);
    expect(state.player.moving).toBe(false);
  });
});

describe('villagers skating on a dry winter afternoon', () => {
  it('go out one after the other, and skate together (nobody waits for good)', () => {
    const state = createGameState(generateValidWorld(1), DRY);
    Object.assign(state, { seasonStart: 'winter', day: 1, timeOfDay: DRY.skating.from });
    let together = 0;
    while (state.timeOfDay < DRY.skating.to) {
      stepGame(state, STEP, DRY);
      const { skaters } = state.lakeIce;
      if ([...skaters.values()].filter((s) => s.stage === 'round').length > 1) together += STEP;
    }
    expect(together).toBeGreaterThan(5);
  });

  it.each([46, 1, ISLAND_CONFIG.generation.authoringSeed])(
    'go out on the rink, keep apart, and are all off the ice by evening (seed %i)',
    (seed) => {
      for (const day of [0, 1]) {
        const state = createGameState(generateValidWorld(seed), DRY);
        state.seasonStart = 'winter';
        state.day = day;
        state.timeOfDay = DRY.skating.from - 0.05;
        const skated = new Set<number>();
        let closest = Infinity;
        while (state.timeOfDay < DRY.skating.to + 0.08 && state.day === day) {
          stepGame(state, STEP, DRY);
          const onIce = state.villagers.filter((v) => state.lakeIce.skaters.has(v.id));
          for (const v of onIce) skated.add(v.id);
          for (let a = 0; a < onIce.length; a++) {
            for (let b = a + 1; b < onIce.length; b++) {
              const A = onIce[a];
              const B = onIce[b];
              if (A && B) closest = Math.min(closest, Math.hypot(A.x - B.x, A.y - B.y));
            }
          }
        }
        expect(skated.size).toBeGreaterThan(0);
        expect(skated.size).toBeLessThanOrEqual(DRY.skating.villagers);
        expect(closest).toBeGreaterThan(10);
        expect(state.lakeIce.skaters.size).toBe(0);
        expect(state.villagers.every((v) => v.skate === null)).toBe(true);
      }
    },
    60_000,
  );
});
