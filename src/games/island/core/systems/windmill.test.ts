import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG } from '../config';
import type { Direction } from '../entities/player';
import { createGameState, setHeldTime, stepGame, tapAt, type GameState } from '../game/gameState';
import { MILL_MAP } from '../world/millRoom';
import { ISLAND_KEY_BINDINGS } from './controls';
import { NOON } from './dayNight';
import { makeTestWorld, TEST_TILE } from './testWorld';

const STEP = 1 / 60;
/**
 * Grass: the windmill at (2, 4)–(4, 5), its door (3, 5) stepped up to from (3, 6); the notice
 * board at (6, 7)–(7, 7), read from (6, 8).
 */
const world = makeTestWorld(
  Array.from({ length: 10 }, () => ',,,,,,,,,,'),
  [
    { kind: 'windmill', x: 2, y: 4 },
    { kind: 'notice_board', x: 6, y: 7 },
  ],
);

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, ISLAND_CONFIG);
}

/** Standing at a tile, facing some way, at noon, dry. */
function at(column: number, row: number, facing: Direction): GameState {
  const state = createGameState(world, ISLAND_CONFIG);
  setHeldTime(state, NOON);
  // (No new rolls of the weather's dice while the test runs.)
  Object.assign(state.weather, { raining: false, intensity: 0, timeLeft: 1e9 });
  const x = (column + 0.5) * TEST_TILE;
  const y = (row + 0.5) * TEST_TILE;
  Object.assign(state.player, { x, y, previousX: x, previousY: y, facing });
  stepGame(state, STEP, ISLAND_CONFIG);
  return state;
}

describe('the windmill', () => {
  it('opens for you whenever you walk up to its door', () => {
    const state = at(3, 6, 'up');
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowUp');
    wait(state, 0.1);
    releaseKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowUp');
    wait(state, 1);
    expect(state.mapId).toBe(MILL_MAP);
  });

  it('a tap on its tower walks to the door and in', () => {
    const state = at(8, 9, 'down');
    // (The tower rises over the tiles behind it.)
    tapAt(state, { x: 3.5 * TEST_TILE, y: 2.5 * TEST_TILE }, ISLAND_CONFIG);
    wait(state, 10);
    expect(state.mapId).toBe(MILL_MAP);
  });
});

describe('the notice board', () => {
  it('reads out what is on in the village', () => {
    const target = at(6, 8, 'up').interactTarget;
    expect(target).toMatchObject({ kind: 'object' });
    const pages = target?.kind === 'object' ? target.pages : [];
    expect(pages[0]).toMatch(/^Village notices\. Tonight: /);
    expect(pages.length).toBeGreaterThanOrEqual(3);
  });
});
