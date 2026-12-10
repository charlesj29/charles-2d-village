import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { boatNow, createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { visitorDay } from './visitor';

const STEP = 1 / 30;
/** Dry all day (the boat and the visitor come in the rain too, but the test is easier dry). */
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  seasons: { ...ISLAND_CONFIG.seasons, followCalendar: false, start: 'summer' },
};
const SEEDS = [46, 1, 7];

function stateFor(seed: number, day: number, time: number): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors (nobody walks round them); summer, so the boat comes.
  Object.assign(state, { mapId: 'cottage', day, timeOfDay: time, seasonStart: 'summer' });
  return state;
}

function visitorOf(state: GameState) {
  const visitor = state.villagers.find((v) => v.role === 'visitor');
  if (!visitor) throw new Error('no visitor');
  return visitor;
}

/** Runs the clock to a time of day (same day), calling `each` every step. */
function runTo(state: GameState, time: number, each?: () => void): void {
  while (state.timeOfDay < time) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}

describe('a visitor off the boat', () => {
  it('comes every other boat day', () => {
    const days = Array.from({ length: 10 }, (_, d) => d).filter((d) =>
      visitorDay(d, DRY.boat, DRY.visitor),
    );
    expect(days).toEqual([0, 4, 8]);
  });

  it.each(SEEDS)('has somewhere to land and sights to see (seed %i)', (seed) => {
    const plan = createGameState(generateValidWorld(seed), DRY).visitorPlan;
    expect(plan).not.toBeNull();
    expect(plan?.sights.length).toBeGreaterThanOrEqual(3);
  });

  it.each(SEEDS)(
    'steps ashore as the boat moors, goes round the sights, and leaves on the evening boat (seed %i)',
    (seed) => {
      const state = stateFor(seed, 0, 0.25);
      const visitor = visitorOf(state);
      runTo(state, 0.29);
      expect(visitor.hidden).toBe(true);
      const sightsSeen = new Set<string>();
      runTo(state, 0.6, () => {
        if (visitor.activity === 'visit' && visitor.atErrand && visitor.errand) {
          sightsSeen.add(`${String(visitor.errand.goal.x)},${String(visitor.errand.goal.y)}`);
        }
      });
      expect(visitor.hidden).toBe(false);
      expect(sightsSeen.size).toBeGreaterThanOrEqual(2);
      // Back on the shore by the time the evening boat moors, then aboard.
      let boarded = false;
      runTo(state, 0.8, () => {
        const boat = boatNow(state, DRY);
        if (visitor.hidden && !boarded) {
          boarded = true;
          expect(boat?.moored, 'left on the moored boat').toBe(true);
        }
      });
      expect(visitor.hidden).toBe(true);
      expect(boarded).toBe(true);
    },
    60000,
  );

  it('stays away on other days, and the boat makes no evening run then', () => {
    // Day 2 is a boat day, but not a visitor's.
    const state = stateFor(46, 2, 0.25);
    const visitor = visitorOf(state);
    let seen = false;
    let eveningBoat = false;
    runTo(state, 0.85, () => {
      seen ||= !visitor.hidden;
      eveningBoat ||= state.timeOfDay > 0.6 && boatNow(state, DRY) !== null;
    });
    expect(seen).toBe(false);
    expect(eveningBoat).toBe(false);
  });

  it('stays away in winter (the boat stays home)', () => {
    const state = stateFor(46, 0, 0.25);
    Object.assign(state, { seasonStart: 'winter' });
    const visitor = visitorOf(state);
    let seen = false;
    runTo(state, 0.6, () => {
      seen ||= !visitor.hidden;
    });
    expect(seen).toBe(false);
  });
});
