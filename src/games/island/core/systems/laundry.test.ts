import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { boatDay } from './boat';
import { laundryOut, workOnLaundry, type LaundryLine } from './laundry';
import { NO_RAIN_YET, type Weather } from './weather';

const settings = ISLAND_CONFIG.laundry;
const SHELTER = ISLAND_CONFIG.rainyDay.shelterAt;
const DRY = ISLAND_CONFIG.afterRain.drySeconds;
const STEP = 1 / 30;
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
const dry: Weather = {
  raining: false,
  timeLeft: 10,
  intensity: 0,
  sinceRain: NO_RAIN_YET,
};

function villageAt(time: number): GameState {
  const state = createGameState(generateValidWorld(46), STILL);
  // The player waits indoors, so nobody has to walk round them. (Day 1: no boat to meet.)
  Object.assign(state, { mapId: 'cottage', timeOfDay: time, day: 1 });
  return state;
}

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, STILL);
}

const keeperOf = (state: GameState) => {
  const keeper = state.villagers.find((v) => v.role === 'keeper');
  if (!keeper) throw new Error('no keeper');
  return keeper;
};

describe('the washing', () => {
  it('is out by day when it is dry, and in at night, in the rain and while things are still wet', () => {
    expect(laundryOut(0.4, dry, settings, SHELTER, DRY)).toBe(true);
    expect(laundryOut(0.9, dry, settings, SHELTER, DRY)).toBe(false);
    expect(laundryOut(0.4, { ...dry, raining: true, intensity: 1 }, settings, SHELTER, DRY)).toBe(
      false,
    );
    expect(laundryOut(0.4, { ...dry, sinceRain: DRY / 2 }, settings, SHELTER, DRY)).toBe(false);
    expect(laundryOut(0.4, { ...dry, sinceRain: DRY + 1 }, settings, SHELTER, DRY)).toBe(true);
  });

  it('comes down (or goes up) a piece at a time', () => {
    const line = { stage: 2, work: 0 } as LaundryLine;
    expect(workOnLaundry(line, false, settings.pieceSeconds, settings)).toBe(false);
    expect(line.stage).toBe(1);
    expect(workOnLaundry(line, false, settings.pieceSeconds, settings)).toBe(true);
    expect(line.stage).toBe(0);
    workOnLaundry(line, true, settings.pieceSeconds, settings);
    expect(line.stage).toBe(1);
  });

  it('when it rains, the keeper takes it in, then goes back to work in the rain', () => {
    const state = villageAt(0.47);
    expect(state.laundry.length).toBeGreaterThan(0);
    expect(state.laundry.every((l) => l.stage === 2)).toBe(true);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    let carried = false;
    for (let i = 0; i < 120 / STEP; i++) {
      stepGame(state, STEP, STILL);
      carried ||= keeperOf(state).carrying;
    }
    expect(state.laundry.every((l) => l.stage === 0)).toBe(true);
    expect(carried).toBe(true);
    expect(keeperOf(state).hidden).toBe(false);
    expect(keeperOf(state).activity).toBe('sweep');
    expect(keeperOf(state).atErrand).toBe(true);
    // The basket is put down once the work is under way.
    expect(keeperOf(state).carrying).toBe(false);
  });

  it('in the morning she hangs it out, and late in the afternoon takes it in', () => {
    const morning = villageAt(settings.hangOutAt + 0.01);
    for (const line of morning.laundry) line.stage = 0;
    wait(morning, 90);
    expect(morning.laundry.every((l) => l.stage === 2)).toBe(true);
    const evening = villageAt(settings.takeInAt + 0.01);
    for (const line of evening.laundry) line.stage = 2;
    wait(evening, 90);
    expect(evening.laundry.every((l) => l.stage === 0)).toBe(true);
  });

  it('on a boat morning she meets the boat first, then hangs the washing out', () => {
    const state = villageAt(settings.hangOutAt + 0.01);
    Object.assign(state, { day: 0 });
    expect(boatDay(0, ISLAND_CONFIG.boat)).toBe(true);
    for (const line of state.laundry) line.stage = 0;
    wait(state, 5);
    expect(keeperOf(state).activity).toBe('boat');
    // (The clock stands still here: on to when the boat has gone.)
    state.timeOfDay = ISLAND_CONFIG.boat.meet[1] + 0.001;
    wait(state, 90);
    expect(keeperOf(state).activity).not.toBe('boat');
    expect(state.laundry.every((l) => l.stage === 2)).toBe(true);
  });
});
