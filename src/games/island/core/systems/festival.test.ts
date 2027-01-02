import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { campfireEvening } from './campfire';
import { eveningMusician } from './eveningMusic';
import { danceMoves, festivalEvening, festiveMusicPlays } from './festival';
import { dancing } from './routine';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SETTINGS = ISLAND_CONFIG.festival;
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

function festivalEveningAt(seed: number, time = 0.66): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: time, day: 1 });
  return state;
}

describe('festival evenings', () => {
  it.each([...SEEDS, 14])(
    'gives everyone a festival place of their own, bench or no bench (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), DRY);
      const goals = state.villagers.flatMap((v) => (v.festivalSpot ? [v.festivalSpot.goal] : []));
      const keys = goals.map((g) => `${String(g.x)},${String(g.y)}`);
      expect(new Set(keys).size).toBe(keys.length);
      // Everyone who comes to the festival has one (the night owl's bench is his, if there is one;
      // the visitor and the merchant have gone home by then).
      const without = state.villagers.filter(
        (v) =>
          !v.festivalSpot &&
          !(v.role === 'owl' && state.routinePlaces.bench) &&
          v.role !== 'visitor' &&
          v.role !== 'merchant',
      );
      expect(without.map((v) => v.role)).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'everyone is at the festival before the fireworks, tea or no tea (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), DRY);
      // From the arrival on, a whole day to the festival evening (as it really goes).
      Object.assign(state, { mapId: 'cottage' });
      const day = [1, 2, 3, 4].find((d) => festivalEvening(d, SETTINGS)) ?? 1;
      while (!(state.day === day && state.timeOfDay >= SETTINGS.fireworks[0])) {
        stepGame(state, STEP, DRY);
      }
      const late = state.villagers.filter((v) => v.activity === 'gather' && !v.atErrand);
      expect(late.map((v) => v.role)).toEqual([]);
      expect(state.villagers.some((v) => v.activity === 'tea')).toBe(false);
    },
    120000,
  );

  it('take turns with the campfire and the well: the campfire first, then the festival', () => {
    const kinds = [0, 1, 2, 3, 4, 5].map((day) =>
      campfireEvening(day, ISLAND_CONFIG.campfire)
        ? 'campfire'
        : festivalEvening(day, SETTINGS)
          ? 'festival'
          : 'well',
    );
    expect(kinds).toEqual(['campfire', 'festival', 'well', 'campfire', 'festival', 'well']);
  });

  it.each(SEEDS)(
    'pairs dance facing each other; the night owl plays, Old Tom watches (seed %i)',
    (seed) => {
      const state = festivalEveningAt(seed);
      let pairsSeen = false;
      let musician = false;
      let tomSitting = false;
      for (let i = 0; i < (0.22 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
        stepGame(state, STEP, DRY);
        const dancers = state.villagers.filter(dancing);
        for (const a of dancers) {
          const partner = dancers.find(
            (b) => b !== a && Math.abs(b.x - a.x) === TILE && b.y === a.y,
          );
          if (partner) pairsSeen = true;
        }
        const player = eveningMusician(state.villagers, true);
        if (player?.role === 'owl') musician = true;
        const tom = state.villagers.find((v) => v.role === 'rancher');
        if (tom?.sitting && tom.activity === 'gather') tomSitting = true;
      }
      expect(pairsSeen).toBe(true);
      expect(musician).toBe(true);
      expect(tomSitting).toBe(true);
    },
  );

  it('dancers step and turn, then rest facing their partner', () => {
    const beats = SETTINGS.danceBeats + SETTINGS.restBeats;
    const moves = Array.from({ length: beats }, (_, b) =>
      danceMoves((b + 0.5) * SETTINGS.danceBeat, 'right', SETTINGS),
    );
    expect(moves.slice(0, SETTINGS.danceBeats).every((m) => m.stepping)).toBe(true);
    expect(new Set(moves.map((m) => m.facing)).size).toBeGreaterThan(2);
    for (const m of moves.slice(SETTINGS.danceBeats))
      expect(m).toEqual({ facing: 'right', stepping: false });
  });

  it('is called off in the rain: everyone goes home', () => {
    const state = festivalEveningAt(46, 0.74);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    const still: IslandConfig = { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } };
    for (let i = 0; i < 150 / STEP; i++) stepGame(state, STEP, still);
    expect(state.villagers.filter(dancing)).toEqual([]);
    for (const v of state.villagers.filter((x) => x.role !== 'owl'))
      expect(v.hidden, v.role).toBe(true);
  });

  it('the festive tune plays near the well on a dry festival evening, not elsewhere or other evenings', () => {
    const well = { x: 40, y: 40 };
    const near = { x: 44, y: 42 };
    const far = { x: 40 + SETTINGS.musicRangeTiles + 2, y: 40 };
    const time = (SETTINGS.music[0] + SETTINGS.music[1]) / 2;
    expect(festiveMusicPlays(1, false, time, near, well, SETTINGS)).toBe(true);
    expect(festiveMusicPlays(1, false, time, far, well, SETTINGS)).toBe(false);
    expect(festiveMusicPlays(1, true, time, near, well, SETTINGS)).toBe(false);
    expect(festiveMusicPlays(2, false, time, near, well, SETTINGS)).toBe(false);
    expect(festiveMusicPlays(1, false, 0.3, near, well, SETTINGS)).toBe(false);
    expect(festiveMusicPlays(1, false, time, null, well, SETTINGS)).toBe(false);
  });
});
