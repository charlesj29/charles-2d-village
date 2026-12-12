import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { COCOA_COLD, COCOA_ENOUGH, COCOA_LINES } from '../content/cocoa';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { generateValidWorld } from '../generation/testUtils';
import { hasCocoa } from '../systems/cocoaStand';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const HOME = ISLAND_CONFIG.generation.authoringSeed;

function winter(seed: number, time: number, day = 0): GameState {
  const state = createGameState(generateValidWorld(seed), DRY, 7);
  Object.assign(state, { seasonStart: 'winter', timeOfDay: time, day });
  return state;
}

const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};

function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
}

/** In front of the stand, facing it. */
function atTheStand(time: number): GameState {
  const state = winter(HOME, time);
  const tile = state.cocoa.stand?.tile;
  if (!tile) throw new Error('no stand');
  const at = { x: (tile.x + 0.5) * TILE, y: (tile.y + 1.5) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'up' });
  stepGame(state, STEP, DRY);
  return state;
}

describe('cocoa by the rink', () => {
  it('you take a cup, carry it about, and in time it is finished', () => {
    const state = atTheStand(0.5);
    expect(state.interactTarget?.kind).toBe('cocoa');
    press(state);
    expect(state.dialog?.pages).toEqual(COCOA_LINES);
    expect(state.cocoa.cupSeconds).toBe(DRY.cocoa.cupSeconds);
    press(state);
    press(state);
    expect(state.dialog).toBeNull();
    stepGame(state, STEP, DRY);
    expect(state.interactTarget?.pages).toEqual([COCOA_ENOUGH]);
    run(state, DRY.cocoa.cupSeconds + 1);
    expect(state.cocoa.cupSeconds).toBe(0);
  });

  it('is empty at night, and not there at all without the ice', () => {
    const night = atTheStand(0.1);
    expect(night.interactTarget?.pages).toEqual([COCOA_COLD]);
    press(night);
    expect(night.cocoa.cupSeconds).toBe(0);
    const summer = atTheStand(0.5);
    summer.seasonStart = 'summer';
    run(summer, 0.1);
    expect(summer.interactTarget).toBeNull();
  });

  it('a tap on it walks up and takes a cup; nobody walks through it', () => {
    const state = atTheStand(0.5);
    const tile = state.cocoa.stand?.tile ?? { x: 0, y: 0 };
    const away = { x: (tile.x + 0.5) * TILE, y: (tile.y + 3.5) * TILE };
    Object.assign(state.player, { ...away, previousX: away.x, previousY: away.y });
    tapAt(state, { x: (tile.x + 0.5) * TILE, y: (tile.y + 0.5) * TILE }, DRY);
    run(state, 4);
    expect(state.dialog?.pages).toEqual(COCOA_LINES);
    expect(state.player.y).toBeGreaterThan((tile.y + 1) * TILE);
  });

  it.each([HOME, 1, 46])(
    'the skaters stop there when they come off the ice, then go on to their evening (seed %i)',
    (seed) => {
      const state = winter(seed, DRY.skating.from - 0.05);
      const stand = state.cocoa.stand;
      if (!stand) throw new Error('no stand');
      const skated = new Set<number>();
      const drank = new Set<number>();
      while (state.timeOfDay < DRY.cocoa.until + 0.03 && state.day === 0) {
        stepGame(state, STEP, DRY);
        for (const v of state.villagers) {
          if (state.lakeIce.skaters.has(v.id)) skated.add(v.id);
          if (hasCocoa(v)) drank.add(v.id);
          const onStand =
            Math.floor(v.x / TILE) === stand.tile.x && Math.floor(v.y / TILE) === stand.tile.y;
          expect(onStand && !v.hidden).toBe(false);
        }
      }
      expect(skated.size).toBeGreaterThan(0);
      for (const id of skated) expect(drank).toContain(id);
      expect(state.villagers.some((v) => v.activity === 'cocoa')).toBe(false);
    },
  );

  it('on a campfire evening the postman has a cup too, beside the only skater', () => {
    const state = winter(HOME, DRY.cocoa.from - 0.02);
    const postman = state.villagers.find((v) => v.role === 'postman');
    if (!postman) throw new Error('no postman');
    while (state.timeOfDay < DRY.cocoa.until - 0.01 && !hasCocoa(postman)) {
      stepGame(state, STEP, DRY);
    }
    expect(hasCocoa(postman)).toBe(true);
    const cups = new Set<number>();
    while (state.timeOfDay < DRY.cocoa.until) {
      stepGame(state, STEP, DRY);
      const now = state.villagers.filter(hasCocoa);
      if (now.length > 1) now.forEach((v) => cups.add(v.id));
    }
    expect(cups.size).toBe(2);
    expect(cups).toContain(postman.id);
  });

  it('keeps what it says to a page', () => {
    for (const line of [...COCOA_LINES, COCOA_ENOUGH, COCOA_COLD]) {
      expect(line.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    }
  });
});
