import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';

const STEP = 1 / 30;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, ISLAND_CONFIG.generation.authoringSeed];

function inSeason(seed: number, season: GameState['seasonStart']): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors; a morning in the season's first day.
  Object.assign(state, { mapId: 'cottage', seasonStart: season, timeOfDay: 0.3, day: 0 });
  return state;
}

function runFor(state: GameState, seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}

describe("the kid's snowman", () => {
  it.each(SEEDS)('has a place in the field, the kid standing beside it (seed %i)', (seed) => {
    const snowman = inSeason(seed, 'winter').playmates?.snowman;
    expect(snowman).toBeTruthy();
    if (!snowman) return;
    expect(snowman.stand).toBe(snowman.spot - 1);
    expect(snowman.size).toBe(0);
  });

  it.each([...SEEDS, 4])('keeps a tile clear of the villagers’ errand spots (seed %i)', (seed) => {
    const state = inSeason(seed, 'winter');
    const snowman = state.playmates?.snowman;
    if (!snowman) return;
    const width = state.world.width;
    const at = (tile: number) => ({ x: tile % width, y: Math.floor(tile / width) });
    const spots = [
      ...(state.post?.stops.flatMap((stop) => stop.spots.map((e) => e.goal)) ?? []),
      ...state.routinePlaces.gather.map((g) => g.tile),
    ];
    for (const tile of [snowman.spot, snowman.stand]) {
      const t = at(tile);
      for (const k of spots)
        expect(Math.max(Math.abs(k.x - t.x), Math.abs(k.y - t.y))).toBeGreaterThan(1);
    }
  });

  it.each(SEEDS)('gets built in winter, and nobody walks through it (seed %i)', (seed) => {
    const state = inSeason(seed, 'winter');
    const p = state.playmates;
    if (!p?.snowman) throw new Error('no snowman');
    const snowman = p.snowman;
    const tile = (x: number, y: number): number =>
      Math.floor(y / 16) * state.world.width + Math.floor(x / 16);
    let built = false;
    // A good two winter days of play (the kid builds between games, whenever the fancy takes).
    runFor(state, 2.2 * DRY.dayNight.dayLengthSeconds, () => {
      if (snowman.size >= 1) built = true;
      if (snowman.size > 0) {
        expect(tile(p.kid.x, p.kid.y)).not.toBe(snowman.spot);
        expect(tile(p.dog.x, p.dog.y)).not.toBe(snowman.spot);
      }
    });
    expect(built).toBe(true);
  });

  it('is never built outside winter, and melts away once winter is over', () => {
    const summer = inSeason(46, 'summer');
    runFor(summer, 150);
    expect(summer.playmates?.snowman?.size).toBe(0);
    const winter = inSeason(46, 'winter');
    const snowman = winter.playmates?.snowman;
    if (!snowman) throw new Error('no snowman');
    snowman.size = 1;
    runFor(winter, 20);
    expect(snowman.size).toBe(1);
    winter.seasonStart = 'spring';
    runFor(winter, DRY.playmates.snowmanMeltSeconds + 5);
    expect(snowman.size).toBe(0);
  });
});
