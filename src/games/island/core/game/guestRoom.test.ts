import { expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { BOOK_SIGNED, BOOK_SIGNING, WOKE_UPSTAIRS } from '../content/innRoom';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { INN_MAP } from '../world/inn';
import { GUEST_ROOM_MAP } from '../world/innRoom';
import { getDoorFrontTile } from '../world/world';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';
import { recallRooms, rememberRooms } from './visitMemory';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const middle = (tile: number): number => (tile + 0.5) * TILE;

function wait(state: GameState, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
}
function press(state: GameState, code: string, seconds = 0.05): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, seconds);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, code);
  wait(state, 0.05);
}
function stand(state: GameState, x: number, y: number, facing: string): void {
  const at = { x: middle(x), y: middle(y) };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing });
  wait(state, 0.05);
}
const tileOf = ({ player }: GameState): { x: number; y: number } => ({
  x: Math.floor(player.x / TILE),
  y: Math.floor(player.y / TILE),
});
function atTheInn(timeOfDay = 0.4): GameState {
  const state = createGameState(generateValidWorld(ISLAND_CONFIG.generation.authoringSeed), DRY);
  const inn = state.world.objects.find((o) => o.kind === 'inn');
  const room = state.maps.get(INN_MAP);
  if (!inn || !room) throw new Error('no inn');
  Object.assign(state, {
    timeOfDay,
    world: room,
    mapId: INN_MAP,
    returnPoint: getDoorFrontTile(inn),
  });
  const stairs = room.objects.find((o) => o.kind === 'inn_stairs');
  if (!stairs) throw new Error('no stairs');
  stand(state, stairs.x + 1, stairs.y + 1, 'up');
  return state;
}
function upstairs(timeOfDay?: number): GameState {
  const state = atTheInn(timeOfDay);
  press(state, 'Space');
  wait(state, 1);
  return state;
}
function read(state: GameState): readonly string[] {
  press(state, 'Space');
  const pages = state.dialog?.pages ?? [];
  for (let i = 0; i < 20 && state.dialog; i++) press(state, 'Space');
  return pages;
}

it('is up the stairs, and its door leads back down them, and the inn’s out on to the island', () => {
  const state = upstairs();
  expect(state.mapId).toBe(GUEST_ROOM_MAP);
  expect(state.dialog).toBeNull();
  const outside = state.returnPoint;
  press(state, 'ArrowDown', 0.6);
  wait(state, 1);
  expect(state.mapId).toBe(INN_MAP);
  const inn = state.world;
  const stairs = inn.objects.find((o) => o.kind === 'inn_stairs');
  expect(tileOf(state)).toEqual({ x: (stairs?.x ?? 0) + 1, y: (stairs?.y ?? 0) + 1 });
  // (You don't walk straight back up.)
  wait(state, 1);
  expect(state.mapId).toBe(INN_MAP);
  stand(state, inn.spawn.x, inn.spawn.y, 'down');
  press(state, 'ArrowDown', 0.6);
  wait(state, 1);
  expect(state.mapId).toBe(ISLAND_MAP);
  expect(tileOf(state)).toEqual({ x: outside?.x, y: outside?.y });
});

it('has a bed you wake up in, in the morning, with its own good morning', () => {
  const state = upstairs(0.85);
  stand(state, 3, 3, 'left');
  press(state, 'Space');
  for (let i = 0; i < 30 / STEP && !state.dialog; i++) stepGame(state, STEP, DRY);
  expect(state.dialog?.pages).toEqual([WOKE_UPSTAIRS]);
  expect(state.mapId).toBe(GUEST_ROOM_MAP);
  expect(state.timeOfDay).toBeLessThan(0.5);
});

it('has a seat in the window', () => {
  const state = upstairs();
  stand(state, 5, 3, 'up');
  press(state, 'Space');
  wait(state, 0.5);
  expect(state.player.sitting).not.toBeNull();
  press(state, 'Space');
  expect(state.player.sitting).toBeNull();
});

it('keeps your name in the guest book, on another visit too', () => {
  const state = upstairs();
  stand(state, 10, 3, 'up');
  expect(read(state)).toContain(BOOK_SIGNING);
  expect(read(state)).toContain(BOOK_SIGNED);
  const later = upstairs();
  recallRooms(later, JSON.parse(JSON.stringify(rememberRooms(state))));
  stand(later, 10, 3, 'up');
  expect(read(later)).toContain(BOOK_SIGNED);
});
