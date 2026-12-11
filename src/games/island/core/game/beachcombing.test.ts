import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { SHORE_FINDS } from '../content/shore';
import { makeTestWorld, TEST_TILE } from '../systems/testWorld';
import { createGameState, stepGame, tapAt, type GameState } from './gameState';

const STEP = 1 / 60;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

/** A strip of beach along the sea, and grass behind it. */
function onTheBeach(): GameState {
  const sea = '-'.repeat(24);
  const sand = '.'.repeat(24);
  const grass = ','.repeat(24);
  const state = createGameState(makeTestWorld([sea, sand, sand, grass, grass]), DRY);
  stepGame(state, STEP, DRY);
  return state;
}

function standAt(state: GameState, tile: { x: number; y: number }): void {
  const x = (tile.x + 0.5) * TEST_TILE;
  const y = (tile.y + 0.5) * TEST_TILE;
  Object.assign(state.player, { x, y, previousX: x, previousY: y, facing: 'down' });
}

describe('beachcombing', () => {
  it('the day brings finds to the sand by the sea', () => {
    const state = onTheBeach();
    expect(state.shore.finds.length).toBeGreaterThan(1);
    for (const find of state.shore.finds) expect(find.y === 1 || find.y === 2).toBe(true);
  });

  it('standing on one, Space picks it up and the journal keeps it', () => {
    const state = onTheBeach();
    const find = state.shore.finds[0];
    if (!find) throw new Error('no find');
    standAt(state, find);
    stepGame(state, STEP, DRY);
    expect(state.interactTarget?.kind).toBe('find');
    state.input.presses.push('interact');
    stepGame(state, STEP, DRY);
    expect(state.dialog?.pages[0]).toContain(SHORE_FINDS[find.kind].name);
    expect(state.dialog?.pages[1]).toMatch(/new find for your journal: 1 of 8/);
    expect(find.taken).toBe(true);
    expect(state.shore.found.get(find.kind)).toBe(1);
  });

  it('a tap on one walks there and picks it up', () => {
    const state = onTheBeach();
    const find = state.shore.finds[0];
    if (!find) throw new Error('no find');
    standAt(state, { x: find.x < 12 ? find.x + 4 : find.x - 4, y: 3 });
    tapAt(state, { x: (find.x + 0.5) * TEST_TILE, y: (find.y + 0.5) * TEST_TILE }, DRY);
    for (let i = 0; i < 5 / STEP && !state.dialog; i++) stepGame(state, STEP, DRY);
    expect(find.taken).toBe(true);
    expect(state.dialog?.pages[0]).toContain(SHORE_FINDS[find.kind].name);
  });
});
