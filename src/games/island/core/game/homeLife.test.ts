import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { createGameState, stepGame, type GameState } from './gameState';

const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const AT_HOME_AT_NOON = ['mother', 'father', 'grandmother', 'gardener', 'keeper', 'lumberjack'];
/** (The lumberjack is out in the woods that day, and may be back too late: see `daysOut.trips`.) */
const HOME_THAT_DAY = AT_HOME_AT_NOON.filter((role) => role !== 'lumberjack');

// (The lumberjack is out in the woods that day: see `daysOut.trips`.)
/** A summer's day from late morning till the afternoon, with you indoors. */
function overMidday(seed: number, look: (state: GameState) => void): void {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { mapId: 'cottage', timeOfDay: 0.45, day: 2, seasonStart: 'summer' });
  while (state.timeOfDay < 0.68) {
    stepGame(state, 1 / 30, DRY);
    look(state);
  }
}

describe('home over midday', () => {
  it.each([4178021422, 7])(
    'everybody with time for it goes in for a while, never all at once, and comes out again (%i)',
    (seed) => {
      const beenIn = new Set<string>();
      let most = 0;
      let last: GameState | null = null;
      overMidday(seed, (state) => {
        last = state;
        const inside = state.villagers.filter((v) => v.hidden && AT_HOME_AT_NOON.includes(v.role));
        inside.forEach((v) => beenIn.add(v.role));
        most = Math.max(most, inside.length);
      });
      expect([...beenIn]).toEqual(expect.arrayContaining(HOME_THAT_DAY));
      expect(most).toBeLessThan(AT_HOME_AT_NOON.length);
      const still = (last as GameState | null)?.villagers.filter(
        (v) => v.hidden && AT_HOME_AT_NOON.includes(v.role),
      );
      expect(still).toEqual([]);
    },
    30_000,
  );

  it('nobody walks off before they are through the door', () => {
    let seen = 0;
    overMidday(7, (state) => {
      for (const villager of state.villagers) {
        if (state.doorways.passing.get(villager)?.way !== 'out') continue;
        seen += 1;
        expect(villager.moving, villager.role).toBe(false);
      }
    });
    expect(seen).toBeGreaterThan(0);
  }, 30_000);
});
