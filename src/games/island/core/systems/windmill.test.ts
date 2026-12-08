import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { WINDMILL_BLUSTERY, WINDMILL_LINES } from '../content/guidance';
import type { Direction } from '../entities/player';
import { createGameState, setHeldTime, stepGame, tapAt, type GameState } from '../game/gameState';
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

/** Standing at a tile, facing some way, at noon; in a shower if `raining`. */
function at(column: number, row: number, facing: Direction, raining = false): GameState {
  const state = createGameState(world, ISLAND_CONFIG);
  setHeldTime(state, NOON);
  // (No new rolls of the weather's dice while the test runs.)
  Object.assign(state.weather, { raining, intensity: raining ? 1 : 0, timeLeft: 1e9 });
  const x = (column + 0.5) * TEST_TILE;
  const y = (row + 0.5) * TEST_TILE;
  Object.assign(state.player, { x, y, previousX: x, previousY: y, facing });
  stepGame(state, STEP, ISLAND_CONFIG);
  return state;
}

describe('the windmill', () => {
  it('tells of Old Tom’s grain and the bakery’s flour at its door', () => {
    expect(at(3, 6, 'up').interactTarget).toMatchObject({ kind: 'object', pages: WINDMILL_LINES });
  });

  it('adds a line on blustery days', () => {
    expect(at(3, 6, 'up', true).interactTarget).toMatchObject({
      kind: 'object',
      pages: [...WINDMILL_LINES, WINDMILL_BLUSTERY],
    });
  });

  it('a tap on its tower walks to the door and reads it', () => {
    const state = at(8, 9, 'down');
    // (The tower rises over the tiles behind it.)
    tapAt(state, { x: 3.5 * TEST_TILE, y: 2.5 * TEST_TILE }, ISLAND_CONFIG);
    wait(state, 10);
    expect(state.dialog?.pages).toEqual(WINDMILL_LINES);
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
