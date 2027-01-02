import { beforeAll, describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import type { Visit } from '../systems/shyVisitor';
import type { World } from '../world/world';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** Dry, and the fox as soon as it may. */
const FOXY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  fox: { ...ISLAND_CONFIG.fox, chance: 1 },
};
const SEEDS = [ISLAND_CONFIG.generation.authoringSeed, 5, 9];
const worlds = new Map<number, World>();
beforeAll(() => SEEDS.forEach((seed) => worlds.set(seed, generateValidWorld(seed))));

function evening(seed: number, config = FOXY, day = 2): GameState {
  const world = worlds.get(seed);
  if (!world) throw new Error('no world');
  const state = createGameState(world, config, 7);
  Object.assign(state, { day, timeOfDay: 0.89 });
  return state;
}

/** Steps on until the fox is out in the open (its visit), or gives up after a night. */
function untilFoxOut(state: GameState): Visit {
  for (let i = 0; i < (0.37 * FOXY.dayNight.dayLengthSeconds) / STEP; i++) {
    stepGame(state, STEP, FOXY);
    const { visit } = state.fox;
    if (visit && Math.hypot(visit.x - visit.from.x, visit.y - visit.from.y) > 4 * TILE)
      return visit;
  }
  throw new Error('no fox all night');
}

function placePlayer(state: GameState, x: number, y: number): void {
  Object.assign(state.player, { x, y, previousX: x, previousY: y });
}

describe('the shy fox', () => {
  it('crosses the village at night: on open ground, smoothly, hidden as it comes and goes', () => {
    for (const seed of SEEDS) {
      const state = evening(seed);
      const { world } = state;
      const dens = state.foxPlaces.dens.map((den) => `${String(den.x)},${String(den.y)}`);
      let visits = 0;
      let last: Visit | null = null;
      for (let i = 0; i < (0.5 * FOXY.dayNight.dayLengthSeconds) / STEP; i++) {
        stepGame(state, STEP, FOXY);
        const { visit } = state.fox;
        if (visit !== last) {
          if (visit) {
            visits += 1;
            expect(dens).toContain(`${String(visit.previousX)},${String(visit.previousY)}`);
            expect(state.timeOfDay >= 0.9 || state.timeOfDay < 0.2).toBe(true);
          } else if (last) {
            expect(dens).toContain(`${String(last.x)},${String(last.y)}`);
          }
          last = visit;
        }
        if (!visit) continue;
        const tile = Math.floor(visit.y / TILE) * world.width + Math.floor(visit.x / TILE);
        if (visit.lift === 0) expect(world.blocked[tile]).toBe(0);
        const moved = Math.hypot(visit.x - visit.previousX, visit.y - visit.previousY);
        expect(moved).toBeLessThanOrEqual(FOXY.fox.boltTilesPerSecond * TILE * STEP + 1e-6);
      }
      expect(visits).toBeGreaterThan(0);
      expect(state.fox.visit).toBeNull(); // (home again by morning)
    }
  });

  it('bolts from someone walking up to it, and gets away', () => {
    const state = evening(SEEDS[0] ?? 0);
    const visit = untilFoxOut(state);
    placePlayer(state, visit.x + 3 * TILE, visit.y);
    state.player.moving = true;
    stepGame(state, STEP, FOXY);
    state.fox.stillSeconds = 0;
    stepGame(state, STEP, FOXY);
    expect(visit.bolting).toBe(true);
    let nearest = Infinity;
    for (let i = 0; i < 15 / STEP && state.fox.visit; i++) {
      stepGame(state, STEP, FOXY);
      nearest = Math.min(
        nearest,
        Math.hypot(visit.x - state.player.x, visit.y - state.player.y) / TILE,
      );
    }
    expect(state.fox.visit).toBeNull();
    expect(nearest).toBeGreaterThan(1);
  });

  it('lets someone who keeps still be near, but not right beside it', () => {
    const state = evening(SEEDS[0] ?? 0);
    const visit = untilFoxOut(state);
    state.fox.stillSeconds = 10;
    placePlayer(state, visit.x + 3 * TILE, visit.y);
    stepGame(state, STEP, FOXY);
    expect(visit.bolting).toBe(false);
    placePlayer(state, visit.x + TILE, visit.y);
    stepGame(state, STEP, FOXY);
    expect(visit.bolting).toBe(true);
  });

  it('stays home in the rain, and goes home when it starts', () => {
    const wet = evening(SEEDS[0] ?? 0);
    for (let i = 0; i < 100 / STEP; i++) {
      Object.assign(wet.weather, { raining: true, intensity: 1 });
      stepGame(wet, STEP, FOXY);
      expect(wet.fox.visit).toBeNull();
    }
    const state = evening(SEEDS[0] ?? 0);
    const visit = untilFoxOut(state);
    for (let i = 0; i < 2 / STEP && !visit.homeward; i++) {
      Object.assign(state.weather, { raining: true, intensity: 1 });
      stepGame(state, STEP, FOXY);
    }
    expect(visit.homeward).toBe(true);
  });

  it('changes nothing else on the island', () => {
    const none: IslandConfig = { ...FOXY, fox: { ...FOXY.fox, chance: 0 } };
    const withFox = evening(SEEDS[1] ?? 0);
    const without = evening(SEEDS[1] ?? 0, none);
    for (let i = 0; i < 60 / STEP; i++) {
      stepGame(withFox, STEP, FOXY);
      stepGame(without, STEP, none);
    }
    const everyone = (state: GameState): number[] =>
      [...state.villagers, ...state.rabbits, ...state.animals].flatMap((a) => [a.x, a.y]);
    expect(everyone(withFox)).toEqual(everyone(without));
  });
});
