import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { SLEPT_IN } from '../content/cottage';
import { AWAY_LINES, BUN_LINES, fishLines, SLEPT_IN_LINES } from '../content/noticing';
import { generateValidWorld } from '../generation/testUtils';
import { caughtFish } from '../systems/noticing';
import { takeBun } from './bakeryRoom';
import { createGameState, stepGame, type GameState } from './gameState';
import { recallAbsence, rememberPlace } from './visitMemory';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  // Asking for a hand comes before the news.
  favours: { ...ISLAND_CONFIG.favours, enabled: false },
};
const world = generateValidWorld(46);

/** Steps up to a villager out and about and says hello: the pages of what they say. */
function talkTo(state: GameState, index: number): readonly string[] {
  const villager = state.villagers.filter(
    (v) => !v.hidden && !['visitor', 'baker'].includes(v.role),
  )[index];
  if (!villager) throw new Error('nobody about');
  for (const [dx, dy, facing] of [
    [0, 1, 'up'],
    [0, -1, 'down'],
    [1, 0, 'left'],
    [-1, 0, 'right'],
  ] as const) {
    state.dialog = null;
    const spot = { x: villager.x + dx * TILE, y: villager.y + dy * TILE };
    Object.assign(state.player, { ...spot, previousX: spot.x, previousY: spot.y, facing });
    state.input.presses.push('interact');
    stepGame(state, STEP, DRY);
    if (villager.talking)
      return state.dialog === null ? [] : (state.dialog as { pages: string[] }).pages;
  }
  throw new Error('could not reach them');
}

function morning(): GameState {
  const state = createGameState(world, DRY);
  for (let i = 0; i < 20 / STEP; i++) stepGame(state, STEP, DRY);
  return state;
}

describe('talking to a villager after doing something', () => {
  it('they mention it right after hello, with a smile; then the next one, in other words', () => {
    const state = morning();
    caughtFish(state.deeds, 'pike', state.day + state.timeOfDay);
    expect(talkTo(state, 0)[1]).toBe(fishLines('pike')[0]);
    expect(state.villagers.some((v) => v.talking && v.bubble?.kind === 'smile')).toBe(true);
    expect(talkTo(state, 1)[1]).toBe(fishLines('pike')[1]);
    expect(talkTo(state, 0)).not.toContain(fishLines('pike')[1]);
  });

  it('they see the bun in your hand', () => {
    const state = morning();
    takeBun(state, DRY);
    expect(talkTo(state, 0)[1]).toBe(BUN_LINES[0]);
  });

  it('they are glad to see you after some days away, not after a night', () => {
    const state = morning();
    const DAY = 24 * 60 * 60 * 1000;
    const memory = JSON.parse(JSON.stringify(rememberPlace(state, DRY, 'summer', DAY)));
    recallAbsence(state, memory, 2 * DAY, DRY);
    expect(state.deeds.has('away')).toBe(false);
    recallAbsence(state, { version: 1 }, 9 * DAY, DRY);
    expect(state.deeds.has('away')).toBe(false);
    recallAbsence(state, memory, (1 + DRY.noticing.awayDays) * DAY, DRY);
    expect(talkTo(state, 0)[1]).toBe(AWAY_LINES[0]);
  });
});

describe('a very late night', () => {
  it('you sleep in, and the villagers noticed', () => {
    const state = createGameState(world, DRY);
    const island = { world: state.world, mapId: state.mapId };
    const cottage = state.maps.get('cottage');
    const bed = cottage?.objects.find((o) => o.kind === 'bed');
    if (!cottage || !bed) throw new Error('no bed');
    Object.assign(state, { world: cottage, mapId: 'cottage', timeOfDay: 0.1, day: 1 });
    Object.assign(state.player, { x: (bed.x + 0.5) * TILE, y: (bed.y + 2.5) * TILE, facing: 'up' });
    state.input.presses.push('interact');
    for (let i = 0; i < 6 / STEP; i++) stepGame(state, STEP, DRY);
    expect(state.day).toBe(1);
    expect(state.timeOfDay).toBeGreaterThanOrEqual(DRY.sleep.sleepInUntil);
    expect(state.dialog?.pages).toEqual([SLEPT_IN]);
    state.dialog = null;
    Object.assign(state, island);
    for (let i = 0; i < 10 / STEP; i++) stepGame(state, STEP, DRY);
    expect(talkTo(state, 0)[1]).toBe(SLEPT_IN_LINES[0]);
  });
});
