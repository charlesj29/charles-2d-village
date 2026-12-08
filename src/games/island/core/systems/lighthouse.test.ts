import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG } from '../config';
import { LIGHTHOUSE_LOCKED } from '../content/guidance';
import type { Direction } from '../entities/player';
import { createGameState, setHeldTime, stepGame, tapAt, type GameState } from '../game/gameState';
import { ISLAND_KEY_BINDINGS } from './controls';
import { MIDNIGHT, NOON } from './dayNight';
import { makeTestWorld, TEST_TILE } from './testWorld';

const STEP = 1 / 60;
const SETTINGS = ISLAND_CONFIG.stargazing;
/** Sand by the sea, the lighthouse at (2, 2)–(4, 3): its door is (3, 3), stepped up to from (3, 4). */
const world = makeTestWorld(
  ['---------', '---------', '.........', '.........', '.........', '.........', '.........'],
  [{ kind: 'lighthouse', x: 2, y: 2 }],
);

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, ISLAND_CONFIG);
}

function press(state: GameState, code: string): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  stepGame(state, STEP, ISLAND_CONFIG);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
}

/** Standing at a tile, facing some way, at a time of day. */
function at(column: number, row: number, facing: Direction, time: number): GameState {
  const state = createGameState(world, ISLAND_CONFIG);
  setHeldTime(state, time);
  const x = (column + 0.5) * TEST_TILE;
  const y = (row + 0.5) * TEST_TILE;
  Object.assign(state.player, { x, y, previousX: x, previousY: y, facing });
  stepGame(state, STEP, ISLAND_CONFIG);
  return state;
}

/** At night, in at the door and up to the lamp room. */
function upTop(): { state: GameState; stood: { x: number; y: number } } {
  const state = at(3, 4, 'up', MIDNIGHT);
  const stood = { x: state.player.x, y: state.player.y };
  press(state, 'Space');
  for (let i = 0; i < 600 && state.player.sitting?.climb?.onTop !== true; i++) {
    stepGame(state, STEP, ISLAND_CONFIG);
  }
  return { state, stood };
}

describe('the lighthouse', () => {
  it('is locked by day', () => {
    const state = at(3, 4, 'up', NOON);
    expect(state.interactTarget).toMatchObject({ kind: 'object', pages: LIGHTHOUSE_LOCKED });
    press(state, 'Space');
    expect(state.player.sitting).toBeNull();
    expect(state.dialog?.pages).toEqual(LIGHTHOUSE_LOCKED);
  });

  it('opens at night, only at its door', () => {
    expect(at(3, 4, 'up', MIDNIGHT).interactTarget).toMatchObject({ kind: 'object', sit: true });
    expect(at(2, 4, 'up', MIDNIGHT).interactTarget).toBeNull();
    expect(at(4, 4, 'up', MIDNIGHT).interactTarget).toBeNull();
  });

  it('Space goes in and up; then the view fades to the sea', () => {
    const { state } = upTop();
    const climb = state.player.sitting?.climb;
    expect(climb?.onTop).toBe(true);
    expect(climb?.view).toBe('sea');
    // In the doorway (the renderer hides them there).
    expect(state.player.x).toBe(3.5 * TEST_TILE);
    expect(Math.floor(state.player.y / TEST_TILE)).toBe(3);
    wait(state, SETTINGS.lookSeconds + SETTINGS.fadeInSeconds + 0.1);
    expect(state.sky.view).toBe('sea');
    expect(state.sky.amount).toBe(1);
  });

  it('a step comes back down, out at the door', () => {
    const { state, stood } = upTop();
    wait(state, SETTINGS.lookSeconds + 0.2);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    stepGame(state, STEP, ISLAND_CONFIG);
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    expect(state.player.sitting).toBeNull();
    expect({ x: state.player.x, y: state.player.y }).toEqual(stood);
    expect(state.player.facing).toBe('down');
    wait(state, SETTINGS.fadeOutSeconds + 0.1);
    expect(state.sky.amount).toBe(0);
  });

  it('a tap on its tower walks to the door: in at night, a locked door by day', () => {
    const tapTower = (time: number): GameState => {
      const state = at(7, 6, 'down', time);
      // (The tower rises over the sea tiles behind it.)
      tapAt(state, { x: 3.5 * TEST_TILE, y: 1.5 * TEST_TILE }, ISLAND_CONFIG);
      wait(state, 10);
      return state;
    };
    expect(tapTower(MIDNIGHT).player.sitting?.climb?.onTop).toBe(true);
    const day = tapTower(NOON);
    expect(day.player.sitting).toBeNull();
    expect(day.dialog?.pages).toEqual(LIGHTHOUSE_LOCKED);
  });
});
