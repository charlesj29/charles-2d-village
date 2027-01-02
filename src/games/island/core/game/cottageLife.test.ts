import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { GOOD_MORNING, NOT_SLEEPY, SITTING_TOGETHER } from '../content/cottage';
import { generateValidWorld } from '../generation/testUtils';
import { sitOn } from '../systems/seat';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

function inTheCottage(time: number): GameState {
  const state = createGameState(generateValidWorld(46), DRY);
  const cottage = state.maps.get('cottage');
  if (!cottage) throw new Error('no cottage');
  Object.assign(state, { world: cottage, mapId: 'cottage', timeOfDay: time, day: 0 });
  return state;
}

/** Stands the player just below a thing in the cottage, facing it, and presses Space. */
function useThing(state: GameState, kind: string): void {
  const thing = state.world.objects.find((o) => o.kind === kind);
  if (!thing) throw new Error(`no ${kind}`);
  Object.assign(state.player, {
    x: (thing.x + 0.5) * TILE,
    y: (thing.y + (kind === 'bed' ? 2 : 1) + 0.5) * TILE,
    facing: 'up',
  });
  stepGame(state, STEP, DRY);
  state.input.presses.push('interact');
  stepGame(state, STEP, DRY);
}

const waitFor = (state: GameState, seconds: number, config = DRY): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, config);
};

describe('the cottage bed', () => {
  it('at night: off to sleep, the night passes in the dark, and it is morning the next day', () => {
    const state = inTheCottage(0.85);
    useThing(state, 'bed');
    expect(state.sleep).not.toBeNull();
    // A moment in the dark while the night passes.
    waitFor(state, 1);
    expect(state.sleep?.phase).toBe('asleep');
    waitFor(state, 5);
    expect(state.sleep).toBeNull();
    expect(state.day).toBe(1);
    expect(state.timeOfDay).toBeGreaterThanOrEqual(DRY.sleep.wakeAt);
    expect(state.timeOfDay).toBeLessThan(DRY.sleep.wakeAt + 0.03);
    expect(state.dialog?.pages).toEqual([GOOD_MORNING]);
  });

  it('after midnight it is the same day’s morning', () => {
    const state = inTheCottage(0.1);
    useThing(state, 'bed');
    waitFor(state, 6);
    expect(state.day).toBe(0);
  });

  it('by day: not sleepy yet', () => {
    const state = inTheCottage(0.45);
    useThing(state, 'bed');
    expect(state.sleep).toBeNull();
    expect(state.dialog?.pages).toEqual([NOT_SLEEPY]);
  });
});

describe('tea at the cottage table', () => {
  it('sits you on a chair facing the table with a cup; it is over once you get up', () => {
    const state = inTheCottage(0.4);
    useThing(state, 'table');
    expect(state.player.sitting).not.toBeNull();
    expect(state.cottageTea).not.toBeNull();
    const chair = state.cottageTea?.chair;
    const table = state.cottageTea?.table;
    if (!chair || !table) throw new Error('no tea');
    expect(state.player.facing).toBe(chair.x < table.x ? 'right' : 'left');
    state.input.presses.push('interact');
    waitFor(state, 0.2);
    expect(state.player.sitting).toBeNull();
    expect(state.cottageTea).toBeNull();
  });
});

describe('sitting together', () => {
  it('a villager sitting beside you says something now and then', () => {
    // The clock stands still, so they stay and read.
    const still = { ...DRY, dayNight: { ...DRY.dayNight, dayLengthSeconds: 1e9 } };
    const state = createGameState(generateValidWorld(46), still);
    // (Just before they go in to dinner at Old Tom's.)
    Object.assign(state, { timeOfDay: 0.493 });
    const bench = state.routinePlaces.bench;
    const owl = state.villagers.find((v) => v.role === 'owl');
    if (!bench || !owl) throw new Error('no bench');
    // The night owl reading on the plaza bench, and you sitting down beside them.
    Object.assign(owl, { x: (bench.x + 0.5) * TILE, y: (bench.y + 1.5) * TILE, activity: 'read' });
    waitFor(state, 0.1, still);
    Object.assign(owl, { x: (bench.x + 0.5) * TILE, y: (bench.y + 1.5) * TILE });
    sitOn(owl, bench, TILE);
    Object.assign(owl, {
      atErrand: true,
      errand: { goal: { x: bench.x, y: bench.y + 1 }, facing: 'down', bench, goInside: false },
    });
    Object.assign(state.player, { x: (bench.x + 1.5) * TILE, y: (bench.y + 1.5) * TILE });
    expect(sitOn(state.player, bench, TILE, [owl])).toBe(true);
    waitFor(state, DRY.company.firstAfterSeconds - 1, still);
    expect(state.dialog).toBeNull();
    waitFor(state, 2, still);
    const line = state.dialog?.pages[0] ?? '';
    expect(SITTING_TOGETHER.bench.day).toContain(line);
    // Close it; later they say another.
    state.input.presses.push('interact');
    waitFor(state, 0.1, still);
    expect(state.dialog).toBeNull();
    expect(state.player.sitting).not.toBeNull();
    waitFor(state, DRY.company.everySeconds + 1, still);
    expect(state.dialog?.pages[0]).not.toBe(line);
  });
});
