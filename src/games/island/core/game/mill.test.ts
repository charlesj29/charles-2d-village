import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import {
  cartWords,
  MILL_BLUSTERY,
  ROPE_ENOUGH,
  ROPE_PULLED,
  ROPE_TURNING,
  STONES_STILL,
  STONES_TURNING,
} from '../content/mill';
import { loadBakedIsland } from '../world/bakedIsland';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { MILL_MAP } from '../world/millRoom';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const { grindSeconds, cartHolds } = DRY.windmill;

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
}
function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  wait(state, 0.05);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  wait(state, 0.05);
}
function inTheMill(): GameState {
  const state = createGameState(loadBakedIsland(), DRY);
  const room = state.maps.get(MILL_MAP);
  if (!room) throw new Error('no mill');
  Object.assign(state, { world: room, mapId: MILL_MAP, returnPoint: state.world.spawn });
  return state;
}
/** Walks up to a tile's upper neighbour and reads it to the end. */
function read(state: GameState, x: number, y: number): readonly string[] {
  const at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'up' });
  wait(state, 0.05);
  press(state);
  const pages = state.dialog?.pages ?? [];
  for (let i = 0; i < 20 && state.dialog; i++) press(state);
  return pages;
}
const atRope = (state: GameState): readonly string[] => read(state, 9, 2);
const atStones = (state: GameState): readonly string[] => read(state, 6, 3);
const atCart = (state: GameState): readonly string[] => read(state, 9, 6);

describe('grinding', () => {
  it('starts with a pull at the rope, and leaves a sack on the cart', () => {
    const state = inTheMill();
    expect(atStones(state)).toEqual([STONES_STILL]);
    expect(atCart(state)).toEqual([cartWords(0, cartHolds)]);
    expect(atRope(state)).toEqual(ROPE_PULLED);
    expect(atRope(state)).toEqual([ROPE_TURNING]);
    expect(atStones(state)).toEqual([STONES_TURNING]);
    wait(state, grindSeconds);
    expect(state.mill).toMatchObject({ grinding: 0, sacks: 1 });
    expect(atCart(state)).toEqual([cartWords(1, cartHolds)]);
  });

  it('stops at a full cart, which is empty again tomorrow', () => {
    const state = inTheMill();
    for (let i = 0; i < cartHolds; i++) {
      atRope(state);
      wait(state, grindSeconds);
    }
    expect(atRope(state)).toEqual([ROPE_ENOUGH]);
    wait(state, 1);
    expect(state.mill).toMatchObject({ grinding: 0, sacks: cartHolds });
    state.day += 1;
    wait(state, 0.1);
    expect(state.mill.sacks).toBe(0);
  });
});

it('hears the wind at the gears in a shower', () => {
  const state = inTheMill();
  expect(read(state, 2, 3)).not.toContain(MILL_BLUSTERY);
  Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
  expect(read(state, 2, 3)).toContain(MILL_BLUSTERY);
});
