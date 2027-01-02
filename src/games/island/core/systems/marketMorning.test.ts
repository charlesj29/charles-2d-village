import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { toIndex } from '@/shared/engine/grid';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const { dayLengthSeconds, startTime } = ISLAND_CONFIG.dayNight;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, 7, ISLAND_CONFIG.generation.authoringSeed];
/** As much of the village as you see from the well. */
const SQUARE = { x: 9, y: 7 };

/** Who is out in the square. */
function inTheSquare(state: GameState): string[] {
  const well = state.world.objects.find((o) => o.kind === 'well');
  if (!well) throw new Error('no well');
  return state.villagers
    .filter(
      (v) =>
        !v.hidden &&
        Math.abs(v.x / TILE - (well.x + 1)) <= SQUARE.x &&
        Math.abs(v.y / TILE - well.y) <= SQUARE.y,
    )
    .map((v) => v.role);
}

describe('a market morning', () => {
  it.each(SEEDS)('is under way when a visit begins (seed %i)', (seed) => {
    const state = createGameState(generateValidWorld(seed), DRY);
    expect(inTheSquare(state).length).toBeGreaterThanOrEqual(3);
    const baker = state.villagers.find((v) => v.role === 'baker');
    expect(baker?.activity).toBe('bake');
    expect(baker?.atErrand).toBe(true);
    // Each on a place of their own, and none on top of you.
    const out = state.villagers.filter((v) => !v.hidden);
    expect(new Set(out.map((v) => `${String(v.x)},${String(v.y)}`)).size).toBe(out.length);
    for (const v of out) {
      expect(Math.hypot(v.x - state.player.x, v.y - state.player.y), v.role).toBeGreaterThan(8);
    }
  });

  it('finds them at home instead when the visit begins in the rain', () => {
    const wet = { ...DRY, weather: { ...DRY.weather, rainingOnArrival: 1 } };
    const state = createGameState(generateValidWorld(46), wet);
    const baker = state.villagers.find((v) => v.role === 'baker');
    expect(baker?.atErrand).toBe(false);
  });

  it.each(SEEDS)('the square is never empty from then till midday (seed %i)', (seed) => {
    const state = createGameState(generateValidWorld(seed), DRY);
    Object.assign(state, { mapId: 'cottage', day: 1 });
    let [people, samples, chats] = [0, 0, 0];
    for (let i = 0; i < ((0.5 - startTime) * dayLengthSeconds) / STEP; i++) {
      stepGame(state, STEP, DRY);
      if (i % 30 !== 0) continue;
      const here = inTheSquare(state).length;
      expect(here, `at ${state.timeOfDay.toFixed(2)}`).toBeGreaterThan(0);
      people += here;
      samples += 1;
      chats += state.villagers.filter((v) => v.chat !== null).length;
    }
    expect(people / samples).toBeGreaterThan(2);
    // (On a small island they may stand too far apart to talk.)
    if (seed === ISLAND_CONFIG.generation.authoringSeed) expect(chats).toBeGreaterThan(0);
  });

  it.each(SEEDS)('whoever stands and talks is in nobody’s way (seed %i)', (seed) => {
    const state = createGameState(generateValidWorld(seed), DRY);
    const { market, well, mingle, gather } = state.routinePlaces;
    const key = (t: { x: number; y: number }): number => toIndex(state.world, t.x, t.y);
    const spots = new Set(mingle.map((s) => key(s.tile)));
    expect(spots.size).toBeGreaterThanOrEqual(3);
    for (const s of spots) expect(gather.some((g) => key(g.tile) === s)).toBe(true);
    const errands = [
      ...(market ? [market.counter.goal, ...market.line.map((e) => e.goal)] : []),
      ...(well ? [well.tile] : []),
      ...(state.merchant.plan?.stall.tiles ?? []),
    ];
    for (const tile of errands) expect(spots.has(key(tile))).toBe(false);
  });
});
