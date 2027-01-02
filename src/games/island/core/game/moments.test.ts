import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { campfireEvening } from '../systems/campfire';
import { festivalEvening } from '../systems/festival';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const TILE = ISLAND_CONFIG.map.tileSizePx;

/** Steps on until `time` of the day (0..1), today or the next. */
function stepUntil(state: GameState, time: number, watch: () => void = () => undefined): void {
  const steps = DRY.dayNight.dayLengthSeconds / STEP;
  for (
    let i = 0;
    i < steps && Math.abs(state.timeOfDay - time) > STEP / DRY.dayNight.dayLengthSeconds;
    i++
  ) {
    stepGame(state, STEP, DRY);
    watch();
  }
}

/** Stays a few tiles from whoever has gathered for the evening (as a visitor would, to watch). */
function joinTheGathering(state: GameState): void {
  const there = state.villagers.find((v) => v.activity === 'gather' && v.atErrand && !v.hidden);
  if (!there) return;
  Object.assign(state.player, { x: there.x, y: there.y + 3 * TILE });
  Object.assign(state.player, { previousX: state.player.x, previousY: state.player.y });
}

describe('moments on a real island', () => {
  it('sees the campfire evening and the festival night from among the villagers', () => {
    const seed = ISLAND_CONFIG.generation.authoringSeed;
    const state = createGameState(generateValidWorld(seed), DRY, 11);
    state.seasonStart = 'summer';
    expect(campfireEvening(state.day, DRY.campfire)).toBe(true);
    stepUntil(state, 0.6);
    // (Only the visitor so far, off the morning boat by the dock where you start.)
    expect([...state.moments.seen.keys()].filter((id) => id !== 'visitor')).toEqual([]);
    stepUntil(state, 0.85, () => joinTheGathering(state));
    expect(state.moments.seen.get('campfire')).toBe(1);
    expect(state.moments.seen.has('festival')).toBe(false);
    expect(state.moments.latest).toBe('campfire');

    stepUntil(state, 0.6);
    expect(festivalEvening(state.day, DRY.festival)).toBe(true);
    stepUntil(state, 0.85, () => joinTheGathering(state));
    expect(state.moments.seen.get('festival')).toBe(1);
    expect(state.moments.seen.get('campfire')).toBe(1);
  });
});

describe('moments by the lake', () => {
  // Grass round a lake, with room to stand well away from it on the left.
  const rows = [
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,llllll,',
    ',,,,,,,,,,,,,,,,,,,,,,,lLLLLl,',
    ',,,,,,,,,,,,,,,,,,,,,,,llllll,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
  ];

  function standing(x: number, season: GameState['seasonStart'], time: number): GameState {
    const state = createGameState(makeTestWorld(rows), DRY);
    state.seasonStart = season;
    state.timeOfDay = time;
    const spot = { x: (x + 0.5) * TEST_TILE, y: 2.5 * TEST_TILE };
    Object.assign(state.player, { ...spot, previousX: spot.x, previousY: spot.y });
    for (let i = 0; i < 30; i++) stepGame(state, STEP, DRY);
    return state;
  }

  it('sees fireflies on a summer night, near the lake', () => {
    expect(standing(20, 'summer', 0.9).moments.seen.get('fireflies')).toBe(1);
    expect(standing(2, 'summer', 0.9).moments.seen.has('fireflies')).toBe(false);
    expect(standing(20, 'summer', 0.5).moments.seen.has('fireflies')).toBe(false);
    expect(standing(20, 'winter', 0.9).moments.seen.has('fireflies')).toBe(false);
  });

  it('sees a storm when the lightning flashes', () => {
    const state = standing(10, 'summer', 0.5);
    expect(state.moments.seen.has('storm')).toBe(false);
    state.thunder.flashAge = 0;
    for (let i = 0; i < 30; i++) stepGame(state, STEP, DRY);
    expect(state.moments.seen.get('storm')).toBe(1);
  });
});
