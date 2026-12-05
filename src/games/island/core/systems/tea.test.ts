import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { teaToday } from './tea';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

function afternoon(seed: number, day: number): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: 0.5, day });
  return state;
}

describe('afternoon tea', () => {
  it.each(SEEDS)(
    'a clear spot by the door: nothing solid touches it, off the paths (seed %i)',
    (seed) => {
      const state = afternoon(seed, 1);
      const { world } = state;
      expect(state.teaSpots.size).toBeGreaterThan(0);
      for (const spot of state.teaSpots.values()) {
        const { x, y } = spot.table;
        for (let ny = y - 1; ny <= y + 1; ny++) {
          for (let nx = x - 2; nx <= x + 2; nx++) {
            expect(world.blocked[toIndex(world, nx, ny)], `${String(nx)},${String(ny)}`).toBe(0);
          }
        }
        for (let dx = -1; dx <= 1; dx++) {
          expect(world.terrain[toIndex(world, x + dx, y)]).not.toBe(TileId.Path);
        }
      }
    },
  );

  it.each([...SEEDS, 33])(
    'keeps off the spots where the evening gathering stands (seed %i)',
    (seed) => {
      const state = afternoon(seed, 1);
      const key = (t: { x: number; y: number }): string => `${String(t.x)},${String(t.y)}`;
      const gather = new Set(state.routinePlaces.gather.map((spot) => key(spot.tile)));
      for (const spot of state.teaSpots.values()) {
        for (const t of [spot.table, spot.left.goal, spot.right.goal]) {
          expect(gather.has(key(t))).toBe(false);
        }
      }
    },
  );

  it.each(SEEDS)('the day’s two sit facing each other across the table (seed %i)', (seed) => {
    // (Not on a festival evening (day 1): no tea then. These four days take each pair in turn.)
    for (const day of [0, 2, 3, 5]) {
      const state = afternoon(seed, day);
      const tea = teaToday(day, state.villagers, state.teaSpots);
      if (!tea) throw new Error('no tea');
      let together = false;
      for (let i = 0; i < (0.26 * 300) / STEP; i++) {
        stepGame(state, STEP, DRY);
        const { host, guest } = tea;
        if (host.sitting && guest.sitting && host.activity === 'tea' && guest.activity === 'tea') {
          together = true;
          expect(host.facing).toBe('right');
          expect(guest.facing).toBe('left');
          expect(Math.floor(host.x / TILE)).toBe(tea.spot.table.x - 1);
          expect(Math.floor(guest.x / TILE)).toBe(tea.spot.table.x + 1);
        }
      }
      expect(together, `day ${String(day)}`).toBe(true);
      // Then on to the gathering.
      expect(tea.host.activity).not.toBe('tea');
    }
  });

  it('in the rain they have it indoors at the host’s, and the guest comes out of that door', () => {
    const still: IslandConfig = { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } };
    const state = afternoon(46, 1);
    Object.assign(state, { timeOfDay: 0.65 });
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    const tea = teaToday(1, state.villagers, state.teaSpots);
    if (!tea) throw new Error('no tea');
    for (let i = 0; i < 120 / STEP; i++) stepGame(state, STEP, still);
    expect(tea.host.hidden).toBe(true);
    expect(tea.guest.hidden).toBe(true);
    expect(tea.guest.indoorsAt).toEqual(tea.host.door);
    Object.assign(state, { timeOfDay: 0.76 });
    Object.assign(state.weather, { raining: false, intensity: 0 });
    state.rainSense.raining = false;
    // The host comes out first; the guest once the doorstep is clear, out of that same door.
    let firstStep: { x: number; y: number } | null = null;
    for (let i = 0; i < 10 / STEP && !firstStep; i++) {
      stepGame(state, STEP, still);
      if (!tea.guest.hidden)
        firstStep = { x: Math.floor(tea.guest.x / TILE), y: Math.floor(tea.guest.y / TILE) };
    }
    expect(firstStep).toEqual(tea.host.door);
    expect(tea.host.hidden).toBe(false);
  });
});
