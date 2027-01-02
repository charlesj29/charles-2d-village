import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { updateMarket } from './market';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** No shower comes by itself (the clock runs, so the morning moves on). */
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];

function morning(seed: number): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors, so nobody has to walk round them.
  Object.assign(state, { mapId: 'cottage', timeOfDay: 0.3, day: 1 });
  return state;
}

const byRole = (state: GameState, role: string): Villager => {
  const v = state.villagers.find((x) => x.role === role);
  if (!v) throw new Error(`no ${role}`);
  return v;
};

const tileOf = (v: Villager): string =>
  `${String(Math.floor(v.x / TILE))},${String(Math.floor(v.y / TILE))}`;

describe('market morning', () => {
  it.each(SEEDS)('they queue, are served one at a time, and take bread home (seed %i)', (seed) => {
    const state = morning(seed);
    const spots = state.routinePlaces.market;
    if (!spots) throw new Error('no market');
    const counter = `${String(spots.counter.goal.x)},${String(spots.counter.goal.y)}`;
    const shoppers = ['keeper', 'owl'].map((role) => byRole(state, role));
    let twoAtCounter = false;
    let carried = false;
    for (let i = 0; i < (0.42 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
      stepGame(state, STEP, DRY);
      // (Not whoever has their bread and squeezes past the next one on the way out.)
      const waiting = state.villagers.filter(
        (v) => !v.hidden && state.market.served.get(v.id) !== 1,
      );
      const atCounter = waiting.filter((v) => tileOf(v) === counter);
      if (atCounter.length > 1) twoAtCounter = true;
      if (shoppers.some((v) => v.groceries)) carried = true;
    }
    for (const v of shoppers) expect(state.market.served.get(v.id), v.role).toBe(1);
    expect(twoAtCounter).toBe(false);
    expect(carried).toBe(true);
    // By the evening the baskets are put away and the line is gone.
    for (const v of state.villagers) expect(v.groceries, v.role).toBe(false);
    expect(state.market.queue).toEqual([]);
  });

  it('whoever stands in the line steps up when the first is still on the way', () => {
    const state = morning(7);
    const spots = state.routinePlaces.market;
    const [first, second] = [byRole(state, 'keeper'), byRole(state, 'owl')];
    const behind = spots?.line[0]?.goal;
    if (!spots || !behind) throw new Error('no market');
    for (const v of [first, second]) v.activity = 'shop';
    Object.assign(second, {
      x: (behind.x + 0.5) * TILE,
      y: (behind.y + 0.5) * TILE,
      atErrand: true,
    });
    Object.assign(first, { x: (behind.x + 3.5) * TILE, y: second.y, atErrand: false });
    state.market.queue.push(first.id, second.id);
    updateMarket(state.market, spots, [first, second], 1, STEP, DRY.market, TILE);
    expect(state.market.queue).toEqual([second.id, first.id]);
    // On the last step to the counter, they aren't swapped back.
    Object.assign(second, { atErrand: false });
    Object.assign(first, { x: second.x, atErrand: true });
    second.y -= TILE;
    updateMarket(state.market, spots, [first, second], 1, STEP, DRY.market, TILE);
    expect(state.market.queue).toEqual([second.id, first.id]);
  });

  it('nobody is served while the baker is away from the stall', () => {
    const state = morning(46);
    const baker = byRole(state, 'baker');
    const keeper = byRole(state, 'keeper');
    Object.assign(state, { timeOfDay: 0.45 });
    for (let i = 0; i < 40 / STEP; i++) {
      Object.assign(baker, { atErrand: false, route: [] });
      stepGame(state, STEP, { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } });
    }
    expect(state.market.served.has(keeper.id)).toBe(false);
  });

  it('the stall shuts at noon: whoever still waits goes on with their day', () => {
    const state = morning(46);
    Object.assign(state, { timeOfDay: 0.62 });
    const keeper = byRole(state, 'keeper');
    state.market.queue.push(keeper.id);
    Object.assign(keeper, { activity: 'shop' });
    for (let i = 0; i < 20 / STEP; i++) stepGame(state, STEP, DRY);
    expect(state.market.queue).toEqual([]);
    expect(keeper.activity).not.toBe('shop');
  });

  // (About one island in five has no stall.)
  it.each([900, 9])('without a stall nobody waits for one on their doorstep (seed %i)', (seed) => {
    const state = morning(seed);
    expect(state.routinePlaces.market).toBeNull();
    for (let i = 0; i < (0.3 * DRY.dayNight.dayLengthSeconds) / STEP; i++) {
      stepGame(state, STEP, DRY);
      expect(state.villagers.some((v) => v.activity === 'shop')).toBe(false);
    }
  });
});
