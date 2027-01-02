import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { rainyActivity } from './rainyDay';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The clock stands still, no shower comes by itself, and he has no day out (see `daysOut.test.ts`). */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  daysOut: { ...ISLAND_CONFIG.daysOut, enabled: false },
};
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

function dayAt(time: number, seed = 46): { state: GameState; man: Villager } {
  const state = createGameState(generateValidWorld(seed), STILL);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time, day: 1 });
  const man = state.villagers.find((v) => v.role === 'lumberjack');
  if (!man) throw new Error('no lumberjack');
  return { state, man };
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

const tileOf = (v: Villager): { x: number; y: number } => ({
  x: Math.floor(v.x / TILE),
  y: Math.floor(v.y / TILE),
});

describe("the lumberjack's day", () => {
  it.each(SEEDS)('lives in his cabin and splits logs at his block (seed %i)', (seed) => {
    const { state, man } = dayAt(0.25, seed);
    const spots = state.routinePlaces.woodcutter;
    if (!spots) throw new Error('no spots');
    wait(state, 60);
    expect(man.activity).toBe('chop');
    expect(man.atErrand).toBe(true);
    expect(tileOf(man)).toEqual(spots.chop.tile);
  });

  it.each(SEEDS)('works at the forest edge, then has lunch on his stump (seed %i)', (seed) => {
    const forest = dayAt(0.45, seed);
    wait(forest.state, 60);
    expect(forest.man.activity).toBe('forest');
    expect(forest.man.atErrand).toBe(true);
    const lunch = dayAt(0.57, seed);
    wait(lunch.state, 60);
    expect(lunch.man.activity).toBe('lunch');
    expect(lunch.man.sitting).not.toBeNull();
    expect(lunch.man.errand?.bench?.kind).toBe('stump_seat');
  });

  it('takes firewood to the bakery, and is home at night', () => {
    const { state, man } = dayAt(0.3);
    wait(state, 90);
    expect(man.activity).toBe('firewood');
    expect(man.atErrand).toBe(true);
    const bakery = state.world.objects.find((o) => o.kind === 'house_bakery');
    if (bakery) expect(Math.abs(tileOf(man).x - (bakery.x + 2))).toBeLessThanOrEqual(1);
    const night = dayAt(0.95);
    wait(night.state, 90);
    expect(night.man.hidden).toBe(true);
  });

  it('sits on his own stump by the campfire, and there is still room for you', () => {
    const { state, man } = dayAt(0.74);
    state.day = 0;
    wait(state, 200);
    expect(man.sitting).not.toBeNull();
    expect(man.errand?.bench?.kind.startsWith('stump_seat_')).toBe(true);
    const fire = state.world.objects.find((o) => o.kind === 'campfire');
    if (!fire) throw new Error('no campfire');
    expect(Math.abs(man.x / TILE - fire.x)).toBeLessThan(5);
    expect(state.routinePlaces.campfireSeats.length).toBeGreaterThanOrEqual(7);
  });

  it('works on in the rain, but has lunch at home', () => {
    for (const work of ['chop', 'forest', 'stack', 'firewood'] as const) {
      expect(rainyActivity('lumberjack', work, true)).toBe(work);
    }
    expect(rainyActivity('lumberjack', 'lunch', true)).toBe('home');
    expect(rainyActivity('lumberjack', 'gather', true)).toBe('home');
  });
});
