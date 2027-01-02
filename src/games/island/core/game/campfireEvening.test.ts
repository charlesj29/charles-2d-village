import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, stopChance: 0, rainingOnArrival: 0 },
};
const HOME = ISLAND_CONFIG.generation.authoringSeed;
const AWAY: ReadonlySet<string> = new Set(['visitor', 'merchant']);
/** From well before the long walk to the beach, with the whole village there by this time. */
const AFTERNOON = 0.57;
const ALL_THERE = 0.85;

function afternoon(seed: number, season: GameState['seasonStart']): GameState {
  const state = createGameState(generateValidWorld(seed), DRY, 7);
  Object.assign(state, { seasonStart: season, timeOfDay: AFTERNOON, day: 0 });
  return state;
}
const residents = (state: GameState): GameState['villagers'] =>
  state.villagers.filter((v) => !AWAY.has(v.role));

const seated = (state: GameState): number => {
  const seats = new Set(state.routinePlaces.campfireSeats);
  return residents(state).filter((v) => v.sitting && v.errand && seats.has(v.errand)).length;
};

describe('a campfire evening', () => {
  it.each([HOME, 1, 2, 3, 7, 12, 31, 46])(
    'has a seat for everybody and for you (seed %i)',
    (seed) => {
      const state = afternoon(seed, 'summer');
      const seats = residents(state).map((v) => v.campfireSeat);
      expect(seats.every((seat) => seat !== null)).toBe(true);
      expect(new Set(seats).size).toBe(seats.length);
      expect(state.routinePlaces.campfireSeats.length).toBeGreaterThan(seats.length);
    },
  );

  it('the couple share a log, and the lumberjack has a stump', () => {
    const state = afternoon(HOME, 'summer');
    const seatOf = (role: string): (typeof state.villagers)[number]['campfireSeat'] =>
      state.villagers.find((v) => v.role === role)?.campfireSeat ?? null;
    expect(seatOf('mother')?.bench).toBe(seatOf('father')?.bench);
    expect(seatOf('grandmother')?.bench).toBe(seatOf('baker')?.bench);
    expect(seatOf('lumberjack')?.bench?.kind).toMatch(/^stump_seat_/);
  });

  it.each([
    [HOME, 'summer'],
    [HOME, 'winter'],
    [7, 'spring'],
    [46, 'autumn'],
  ] as const)('the whole village sits round the fire together (seed %i, %s)', (seed, season) => {
    const state = afternoon(seed, season);
    let most = 0;
    while (state.timeOfDay < ALL_THERE) {
      stepGame(state, STEP, DRY);
      most = Math.max(most, seated(state));
      if (state.dialog) state.dialog = null;
    }
    expect(most).toBe(residents(state).length);
    // (Old Tom is the first to go, to shut the hens in.)
    expect(seated(state)).toBeGreaterThanOrEqual(residents(state).length - 1);
  });

  it('they are all home again by midnight', () => {
    const state = afternoon(HOME, 'summer');
    while (state.day === 0) stepGame(state, STEP, DRY);
    for (const v of residents(state)) {
      // (Or on the way to a late bowl of soup at the inn.)
      if (v.role !== 'owl') expect(v.hidden || v.activity === 'inn', v.role).toBe(true);
    }
  });
});
