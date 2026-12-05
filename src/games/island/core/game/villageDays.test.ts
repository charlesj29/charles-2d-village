import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { dancing } from '../systems/routine';
import { festivalEvening } from '../systems/festival';
import { createGameState, stepGame } from './gameState';

const STEP = 1 / 30;
/** Showers come and go, with dice of their own (so the user's weather settings never matter here). */
const SHOWERY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, rollEverySeconds: 10, startChance: 0.1, stopChance: 0.2 },
};

describe('three whole days in the village, showers coming and going', () => {
  it('nobody is stuck, nobody stands on anybody, dancing only at festivals, no basket left out', () => {
    const seed = ISLAND_CONFIG.generation.authoringSeed;
    const state = createGameState(generateValidWorld(seed), SHOWERY, seed * 31 + 7);
    Object.assign(state, { mapId: 'cottage' });
    const stuck = new Map<number, number>();
    const together = new Map<string, number>();
    const problems: string[] = [];
    for (let i = 0; i < (3 * SHOWERY.dayNight.dayLengthSeconds) / STEP; i++) {
      stepGame(state, STEP, SHOWERY);
      const out = state.villagers.filter((v) => !v.hidden);
      for (const v of out) {
        const waiting = v.errand !== null && !v.atErrand && !v.moving && !v.talking && !v.chat;
        const s = waiting ? (stuck.get(v.id) ?? 0) + STEP : 0;
        stuck.set(v.id, s);
        if (s > 15) problems.push(`${v.role} stuck (${v.activity})`);
        if (dancing(v) && !festivalEvening(state.day, SHOWERY.festival)) problems.push('dancing');
        if (v.groceries && v.activity !== 'shop' && v.activity !== 'tea' && v.atErrand) {
          problems.push(`${v.role} kept the basket`);
        }
      }
      for (const a of out) {
        for (const b of out) {
          if (a.id >= b.id) continue;
          const key = `${String(a.id)}-${String(b.id)}`;
          const close = Math.abs(a.x - b.x) < 6 && Math.abs(a.y - b.y) < 4;
          const n = close ? (together.get(key) ?? 0) + STEP : 0;
          together.set(key, n);
          if (n > 3) problems.push(`${a.role} and ${b.role} on one spot`);
        }
      }
      if (problems.length > 0) break;
    }
    expect(problems).toEqual([]);
  });
});
