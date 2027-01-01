import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const LAST_DAY = DRY.seasons.lengthDays - 1;
const island = generateValidWorld(46);

const on = (season: GameState['seasonStart'], day: number, time: number): GameState => {
  const state = createGameState(island, DRY);
  Object.assign(state, { seasonStart: season, day, timeOfDay: time });
  stepGame(state, STEP, DRY);
  return state;
};
const trip = (state: GameState): string | undefined => state.ducks?.trip?.mode;
/** Steps until the trip is in this mode (within so many seconds). */
function until(state: GameState, mode: string, seconds: number): void {
  for (let i = 0; i < seconds / STEP && trip(state) !== mode; i++) stepGame(state, STEP, DRY);
  expect(trip(state)).toBe(mode);
}

describe('the ducks and the winter', () => {
  it('fly off the afternoon before the lake freezes, and are gone when it does', () => {
    const state = on('autumn', LAST_DAY, 0.7);
    expect(trip(state)).toBe('here');
    until(state, 'leaving', 12);
    expect(state.lakeIce.frozen).toBe(false);
    until(state, 'away', 10);
    expect(state.lakeIce.frozen).toBe(false);
  });

  it('come back once the ice has gone', () => {
    const state = on('winter', LAST_DAY, 0.27);
    expect(trip(state)).toBe('away');
    until(state, 'returning', 12);
    expect(state.lakeIce.frozen).toBe(false);
    until(state, 'here', 10);
  });

  it('are away all winter, and there in summer, without a flight to be seen', () => {
    expect(trip(on('winter', 0, 0.5))).toBe('away');
    expect(trip(on('summer', 0, 0.5))).toBe('here');
  });

  it('finish their crumbs before they go', () => {
    const state = on('autumn', LAST_DAY, 0.73);
    const { ducks } = state;
    if (!ducks) throw new Error('no ducks');
    Object.assign(ducks, { trip: { mode: 'here', seconds: 0, previousSeconds: 0, direction: 1 } });
    const mother = ducks.ducks[0];
    if (!mother) throw new Error('no mother');
    const spot = { x: mother.x, y: mother.y };
    ducks.meal = {
      ...spot,
      from: spot,
      age: 0,
      left: 2,
      seconds: 2,
      justReached: false,
      reached: true,
    };
    ducks.path = [];
    stepGame(state, STEP, DRY);
    expect(trip(state)).toBe('here');
    until(state, 'leaving', 20);
  });
});
