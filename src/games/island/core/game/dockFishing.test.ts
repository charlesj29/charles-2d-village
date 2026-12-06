import { describe, expect, it } from 'vitest';
import { pressKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { anglerOnYourCatch, FISH } from '../content/fish';
import { createVillager } from '../entities/villager';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';
import { anglerNews, toldTheAngler } from './dockFishing';

const STEP = 1 / 60;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

/** On the dock's planks at (2, 1), the lake below. */
function onTheDock(shallows = false, seasonStart: GameState['seasonStart'] = 'summer'): GameState {
  const water = shallows ? 'llllll' : 'LLLLLL';
  const world = makeTestWorld([',,,,,,', ',,#,,,', water, water]);
  const state = createGameState(world, DRY);
  state.seasonStart = seasonStart;
  Object.assign(state.player, {
    x: 2.5 * TEST_TILE,
    y: 1.5 * TEST_TILE,
    previousX: 2.5 * TEST_TILE,
    previousY: 1.5 * TEST_TILE,
    facing: 'down',
  });
  stepGame(state, STEP, DRY);
  return state;
}

const press = (state: GameState): void => {
  state.input.presses.push('interact');
  stepGame(state, STEP, DRY);
};

const waitFor = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};

/** Waits until a fish bites (or gives up after the longest wait). */
function waitForBite(state: GameState): void {
  for (let i = 0; i < (DRY.fishing.biteAfterSeconds[1] + 1) / STEP; i++) {
    if (state.fishing.line?.phase === 'bite') return;
    stepGame(state, STEP, DRY);
  }
}

describe('fishing off the dock', () => {
  it('facing the water from the planks, Space casts a line; the player waits by it', () => {
    const state = onTheDock();
    expect(state.interactTarget?.kind).toBe('water');
    press(state);
    expect(state.fishing.line?.phase).toBe('waiting');
    expect(state.interactTarget).toBeNull();
  });

  it('a bite struck in time lands a fish: a message, and it counts for this visit', () => {
    const state = onTheDock();
    press(state);
    waitForBite(state);
    expect(state.fishing.line?.phase).toBe('bite');
    press(state);
    expect(state.fishing.line).toBeNull();
    const landed = state.fishing.landed;
    expect(landed).not.toBeNull();
    if (!landed) return;
    expect(state.dialog?.pages[0]).toContain(`You caught ${FISH[landed].name}!`);
    expect(state.dialog?.pages[1]).toContain('1 of 9');
    expect(state.fishing.caught.get(landed)).toBe(1);
    // Reading on to the end closes the message, and the fish is put away.
    press(state);
    press(state);
    expect(state.dialog).toBeNull();
    expect(state.fishing.landed).toBeNull();
  });

  it('a bite left too long gets away, and the wait starts over', () => {
    const state = onTheDock();
    press(state);
    waitForBite(state);
    waitFor(state, DRY.fishing.biteWindowSeconds + 0.1);
    expect(state.fishing.line?.phase).toBe('waiting');
    expect(state.fishing.caught.size).toBe(0);
  });

  it('Space before a bite winds the line in empty', () => {
    const state = onTheDock();
    press(state);
    waitFor(state, 1);
    press(state);
    expect(state.fishing.line).toBeNull();
    expect(state.dialog).toBeNull();
  });

  it('stepping away winds the line in; a key held towards the water does not', () => {
    const state = onTheDock();
    press(state);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    waitFor(state, 0.5);
    expect(state.fishing.line).not.toBeNull();
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowUp');
    stepGame(state, STEP, DRY);
    expect(state.fishing.line).toBeNull();
  });

  it('a tap anywhere strikes too (phones)', () => {
    const state = onTheDock();
    press(state);
    waitForBite(state);
    tapAt(state, { x: 0, y: 0 }, DRY);
    expect(state.fishing.landed).not.toBeNull();
  });

  it('in winter the shallows are ice: no line goes in', () => {
    expect(onTheDock(true, 'winter').interactTarget).toBeNull();
    expect(onTheDock(true, 'summer').interactTarget?.kind).toBe('water');
    expect(onTheDock(false, 'winter').interactTarget?.kind).toBe('water');
  });

  it('not from the sand or grass beside the water', () => {
    const state = onTheDock();
    Object.assign(state.player, { x: 1.5 * TEST_TILE, previousX: 1.5 * TEST_TILE });
    stepGame(state, STEP, DRY);
    expect(state.interactTarget).toBeNull();
  });
});

describe('the angler', () => {
  it('has a word about your best catch, once for each better one', () => {
    const state = onTheDock();
    const angler = createVillager(0, 0, { x: 4, y: 0 }, [], TEST_TILE, 'owl');
    const baker = createVillager(1, 2, { x: 5, y: 0 }, [], TEST_TILE, 'baker');
    expect(anglerNews(state, angler)).toBeNull();
    state.fishing.caught.set('roach', 2);
    expect(anglerNews(state, baker)).toBeNull();
    expect(anglerNews(state, angler)).toBe('roach');
    toldTheAngler(state, angler);
    expect(anglerNews(state, angler)).toBeNull();
    state.fishing.caught.set('goldenCarp', 1);
    expect(anglerNews(state, angler)).toBe('goldenCarp');
    expect(anglerOnYourCatch('goldenCarp')).toContain('golden carp');
  });
});
