import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { SITTING_TOGETHER } from '../content/cottage';
import { GOSSIP } from '../content/gossip';
import { ACTIVITY_GREETINGS } from '../content/guidance';
import { NOTICE_PAGE_MAX, noticePages } from '../content/notices';
import { generateValidWorld } from '../generation/testUtils';
import { comingUp } from '../systems/comingUp';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { villageNews } from '../systems/gossip';
import { HARVESTERS, isAtHarvest } from '../systems/harvest';
import { noticesNow } from '../systems/noticeBoard';
import { comingUpNow } from './comingUpNow';
import { createGameState, noticeFacts, stepGame, tapAt, type GameState } from './gameState';
import { harvestCarried } from './harvestDay';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, stopChance: 0, rainingOnArrival: 0 },
};
const HOME = ISLAND_CONFIG.generation.authoringSeed;
const [FROM, TO] = DRY.harvest.hours;
const ALL_THERE = 0.67;
/** Seconds of rain before the village takes it for a shower. */
const RAIN_NOTICED = 10;

/** The harvest day of a visit begun in autumn (the second day; the festival is that evening). */
function morning(seed = HOME, time = 0.44, day = 1): GameState {
  const state = createGameState(generateValidWorld(seed), DRY, 7);
  Object.assign(state, { seasonStart: 'autumn', timeOfDay: time, day });
  return state;
}
const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};
function until(state: GameState, time: number, each?: () => void): void {
  while (state.timeOfDay < time) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}
function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
}
const seated = (state: GameState): number => state.villagers.filter(isAtHarvest).length;

/** Just above your place, looking at it. */
function comeOver(state: GameState, tilesUp = 1): void {
  const yours = state.harvest.place?.yours;
  if (!yours) throw new Error('no table');
  // (No input for a minute: the camera's tour is on, and the first key would only end that.)
  Object.assign(state, { tour: null, idleSeconds: 0 });
  const at = { x: (yours.x + 0.5) * TILE, y: (yours.y + 0.5 - tilesUp) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'down' });
  stepGame(state, STEP, DRY);
}

describe('the harvest table', () => {
  it.each([HOME, 1, 46])(
    'is carried out, laid with a dish from everyone, and folded up again (seed %i)',
    (seed) => {
      const state = morning(seed);
      const carried = new Set<string>();
      let before = 0;
      until(state, ALL_THERE, () => {
        // (Up it goes, never down again meanwhile; nobody sits down before it stands.)
        expect(state.harvest.setUp).toBeGreaterThanOrEqual(before);
        before = state.harvest.setUp;
        if (before < 1) expect(seated(state)).toBe(0);
        for (const v of state.villagers) {
          const what = harvestCarried(state, v);
          if (what) carried.add(what);
        }
      });
      expect([...carried].sort()).toEqual(['boards', 'dish']);
      expect(seated(state)).toBe(HARVESTERS.length);
      expect(state.harvest.dishes.size).toBe(HARVESTERS.length);
      expect(state.villagers.some((v) => v.activity === 'tea')).toBe(false);
      until(state, TO + 0.001);
      expect(seated(state)).toBe(0);
      expect(state.harvest.dishes.size).toBe(0);
      until(state, TO + DRY.harvest.clearBy + 0.03);
      expect(state.harvest.setUp).toBe(0);
      expect(state.villagers.some((v) => v.activity === 'harvest')).toBe(false);
    },
  );

  it('is not out on another day, nor in the rain', () => {
    const other = morning(HOME, 0.5, 0);
    until(other, 0.6);
    expect(other.harvest.setUp).toBe(0);
    const state = morning();
    until(state, ALL_THERE);
    state.weather.raining = true;
    run(state, RAIN_NOTICED);
    expect(seated(state)).toBe(0);
    run(state, DRY.harvest.setUpSeconds);
    expect(state.harvest.setUp).toBe(0);
  });

  it('you sit down with them, they talk, and it stays till you get up', () => {
    const state = morning();
    until(state, ALL_THERE);
    comeOver(state);
    expect(state.interactTarget?.kind).toBe('harvest');
    press(state);
    expect(state.player.sitting).not.toBeNull();
    expect(state.player.facing).toBe('down');
    run(state, DRY.company.firstAfterSeconds + 1);
    expect(SITTING_TOGETHER.harvest.day).toContain(state.dialog?.pages[0]);
    expect(state.moments.seen.has('harvest')).toBe(true);
    press(state);
    until(state, TO + DRY.harvest.clearBy + 0.03);
    expect(state.harvest.setUp).toBe(1);
    state.dialog = null;
    press(state);
    expect(state.player.sitting).toBeNull();
    run(state, DRY.harvest.setUpSeconds + 1);
    expect(state.harvest.setUp).toBe(0);
  });

  it('a tap on the table walks over and sits down; you can’t walk through it', () => {
    const state = morning();
    until(state, ALL_THERE);
    comeOver(state, 3);
    const { yours, table } = state.harvest.place ?? { yours: { x: 0, y: 0 }, table: [] };
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    run(state, 2);
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    expect(state.player.y).toBeLessThan((table[0]?.y ?? 0) * TILE);
    tapAt(state, { x: (yours.x + 0.5) * TILE, y: (yours.y + 0.5) * TILE }, DRY);
    run(state, 3);
    expect(state.player.sitting).not.toBeNull();
  });

  it('is on the board, in the gossip and in the note under the clock', () => {
    const today = morning(HOME, 0.4);
    const notices = noticesNow(noticeFacts(today, DRY), DRY);
    expect(notices.harvest).toEqual({ kind: 'today', from: FROM, to: TO });
    expect(villageNews({ notices, phase: 'morning', goldenCarp: false })).toContain(
      GOSSIP.harvestToday,
    );
    expect(comingUpNow(morning(HOME, 0.45), DRY)?.id).toBe('harvest');
    const facts = { ...noticeFacts(today, DRY), hasPicnic: false, hasRink: false, wetGrass: false };
    expect(comingUp({ ...facts, time: 0.6 }, DRY)).toMatchObject({ id: 'harvest', state: 'on' });
    const eve = noticesNow(noticeFacts(morning(HOME, 0.4, 0), DRY), DRY);
    expect(eve.harvest).toEqual({ kind: 'soon', inDays: 1 });
    for (const n of [notices, { ...notices, raining: true }, eve]) {
      const page = noticePages(n).find((p) => p.includes('harvest table')) ?? '';
      expect(page.length).toBeGreaterThan(0);
      expect(page.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    }
  });

  it('its words fit their boxes', () => {
    const { day, night } = SITTING_TOGETHER.harvest;
    const { harvestToday, harvestTomorrow } = GOSSIP;
    const words = [...day, ...night, harvestToday, harvestTomorrow, ACTIVITY_GREETINGS.harvest];
    for (const line of words) expect((line ?? '').length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
  });
});
