import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { isPoultry } from './animals';

const STEP = 1 / 30;
/** The clock stands still and no shower comes by itself. */
const STILL: IslandConfig = {
  ...ISLAND_CONFIG,
  dayNight: { ...ISLAND_CONFIG.dayNight, dayLengthSeconds: 1e9 },
  weather: {
    ...ISLAND_CONFIG.weather,
    firstClearSeconds: 1e9,
    minClearSeconds: 1e9,
    maxClearSeconds: 1e9,
  },
};

function farmAt(time: number): GameState {
  const state = createGameState(generateValidWorld(46), STILL);
  Object.assign(state, { mapId: 'cottage', timeOfDay: time });
  return state;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

const birds = (state: GameState) => state.animals.filter((a) => isPoultry(a.kind));

describe("Old Tom's chicken run", () => {
  it('at night he shuts the hen house once every bird is in', () => {
    const state = farmAt(0.86);
    wait(state, 120);
    expect(birds(state).every((a) => a.hidden)).toBe(true);
    expect(state.farm.open).toBe(false);
  });

  it('in the morning the birds wait inside until he opens up, and there are eggs', () => {
    const state = farmAt(0.86);
    wait(state, 120);
    state.farm.eggs = 0;
    // Before he is up (still home), the birds stay in even though the night is over.
    state.timeOfDay = 0.215;
    wait(state, 5);
    expect(state.farm.open).toBe(false);
    expect(birds(state).every((a) => a.hidden)).toBe(true);
    // He comes, opens up; out they come, and the hens have laid.
    state.timeOfDay = 0.245;
    wait(state, 90);
    expect(state.farm.open).toBe(true);
    expect(state.farm.eggs).toBe(STILL.farm.eggsPerMorning);
    expect(birds(state).some((a) => !a.hidden)).toBe(true);
  });

  it('when he feeds them, grain lies by the trough; he collects the eggs and takes them to the stall', () => {
    const feeding = farmAt(0.26);
    wait(feeding, 60);
    expect(feeding.farm.grainSeconds).toBeGreaterThan(0);
    const eggs = farmAt(0.37);
    wait(eggs, 60);
    expect(eggs.farm.eggs).toBe(0);
    eggs.timeOfDay = 0.56;
    wait(eggs, 120);
    expect(eggs.farm.eggsAtStall).toBe(true);
  });
});
