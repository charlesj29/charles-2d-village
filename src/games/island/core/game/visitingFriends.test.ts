import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { CHATTY_CHORES } from '../systems/friends';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const HOME = ISLAND_CONFIG.generation.authoringSeed;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
/** From the market to tea time: in it, the keeper, the mother and the gardener have an hour or two to themselves. */
const IDLE_HOURS = [0.4, 0.62] as const;

interface Visit {
  readonly caller: Villager;
  readonly chatted: boolean;
}

/** Everyone who got to a friend in the idle hours, and whether the two had a word. */
function visits(state: GameState, config: IslandConfig): Visit[] {
  const found = new Map<Villager, boolean>();
  while (state.timeOfDay < IDLE_HOURS[1]) {
    stepGame(state, STEP, config);
    for (const v of state.villagers) {
      if (v.activity !== 'call' || !v.atErrand) continue;
      const friend = state.villagers.find((other) => other.id === v.chat?.partner);
      const near = friend && Math.hypot(friend.x - v.x, friend.y - v.y) <= 2 * TILE;
      found.set(v, found.get(v) === true || near === true);
    }
  }
  return [...found].map(([caller, chatted]) => ({ caller, chatted }));
}

function afternoon(seed: number, config = DRY): GameState {
  const state = createGameState(generateValidWorld(seed), config);
  Object.assign(state, {
    mapId: 'cottage',
    timeOfDay: IDLE_HOURS[0],
    day: 2,
    // (No snow coming: then tea is out on the terrace, and nobody hurries home.)
    seasonStart: 'spring',
  });
  return state;
}

describe('dropping in on friends', () => {
  it.each([HOME, 7])('somebody with nothing to do calls on a friend at work (seed %i)', (seed) => {
    const made = visits(afternoon(seed), DRY);
    expect(made.length).toBeGreaterThan(0);
    expect(made.some((visit) => visit.chatted)).toBe(true);
  });

  it('nobody stops on a doorstep or in the line at the stall, and everyone strolls on', () => {
    const state = afternoon(HOME);
    const longest = new Map<number, number>();
    let now = new Map<number, number>();
    while (state.timeOfDay < IDLE_HOURS[1]) {
      stepGame(state, STEP, DRY);
      const next = new Map<number, number>();
      for (const v of state.villagers) {
        if (v.activity !== 'call' || !v.atErrand || !v.errand) continue;
        const friend = state.villagers.find(
          (other) => other !== v && Math.hypot(other.x - v.x, other.y - v.y) < 1.5 * TILE,
        );
        const { goal } = v.errand;
        if (!friend?.sitting)
          expect(state.noCallers.has(toIndex(state.world, goal.x, goal.y))).toBe(false);
        next.set(v.id, (now.get(v.id) ?? 0) + STEP);
        longest.set(v.id, Math.max(longest.get(v.id) ?? 0, next.get(v.id) ?? 0));
      }
      now = next;
    }
    for (const seconds of longest.values())
      expect(seconds).toBeLessThan(DRY.friends.staySeconds + DRY.social.chatSeconds + 1);
  });

  it('only on friends whose work leaves room for a word', () => {
    expect(CHATTY_CHORES.has('tend')).toBe(true);
    expect(CHATTY_CHORES.has('bake')).toBe(false);
    expect(CHATTY_CHORES.has('home')).toBe(false);
  });
});
