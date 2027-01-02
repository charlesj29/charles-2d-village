import { describe, expect, it } from 'vitest';
import type { TilePoint } from '@/shared/engine/grid';
import { createRng } from '@/shared/engine/random';
import { pressKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import type { Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { updateVillager } from '../systems/wander';
import { BRAMS_CABIN_MAP } from '../world/bramsCabin';
import { createGameState, stepGame, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

// Two who end up in each other's way can always walk apart: in a doorway, or along a row of seats.

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

function standAt(body: GameState['player'], tile: TilePoint, footPx = 0): void {
  const at = { x: (tile.x + 0.5) * TILE, y: (tile.y + 0.5) * TILE + footPx };
  Object.assign(body, { ...at, previousX: at.x, previousY: at.y });
}

/** You have just come into the cabin, and Bram stands `below` tiles further down than you. */
function metBramInTheDoorway(below: number): { state: GameState; bram: Villager } {
  const state = createGameState(generateValidWorld(ISLAND_CONFIG.generation.authoringSeed), DRY);
  const room = state.maps.get(BRAMS_CABIN_MAP);
  const { door, people } = state.bramsCabin;
  const bram = people[0]?.shift.body;
  if (!room || !door || !bram) throw new Error('no cabin');
  Object.assign(state, { world: room, mapId: BRAMS_CABIN_MAP, returnPoint: door });
  standAt(state.player, room.spawn);
  standAt(bram, { x: room.spawn.x, y: room.spawn.y + below });
  bram.hidden = false;
  return { state, bram };
}

describe('walking apart', () => {
  it('lets you step away though somebody stands right where you came in', () => {
    const { state, bram } = metBramInTheDoorway(0);
    // (In the middle of a word: it is up to you to move.)
    bram.talking = true;
    const from = state.player.x;
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowRight');
    for (let i = 0; i < 0.3 / STEP; i++) stepGame(state, STEP, DRY);
    expect(state.player.x).toBeGreaterThan(from + 8);
  });

  it('lets you out when you meet somebody in the doorway: they step back outside', () => {
    const { state, bram } = metBramInTheDoorway(1);
    pressKey(state.input, ISLAND_KEY_BINDINGS, 'ArrowDown');
    for (let i = 0; i < 2 / STEP && state.mapId !== ISLAND_MAP; i++) stepGame(state, STEP, DRY);
    expect(bram.hidden).toBe(true);
    expect(state.mapId).toBe(ISLAND_MAP);
  });

  it('leads away from a seat though somebody sits on the next one until the morning', () => {
    const state = createGameState(generateValidWorld(ISLAND_CONFIG.generation.authoringSeed), DRY);
    const [walker, sitter] = state.villagers;
    const { world } = state;
    const row = world.blocked.findIndex((_, i) => [0, 1, 2, 3].every((n) => !world.blocked[i + n]));
    const seat = { x: (row % world.width) + 2, y: Math.floor(row / world.width) };
    if (!walker || !sitter) throw new Error('nobody');
    const facing = 'down';
    const beside = { x: seat.x - 1, y: seat.y };
    const errand = { goal: beside, facing, bench: beside, goInside: false } as const;
    Object.assign(sitter, { errand, atErrand: true, sitting: true, route: [] });
    // (Both with their feet drawn in, as on the campfire's stools.)
    standAt(sitter, beside, -7);
    standAt(walker, seat, -5);
    const goal = { x: seat.x - 2, y: seat.y };
    Object.assign(walker, {
      errand: { goal, facing, bench: null, goInside: false },
      route: [beside, goal],
      atErrand: false,
      sitting: null,
      pauseTime: 0,
    });
    const crowd = { player: null, villagers: [walker, sitter] };
    const { villagers, player } = DRY;
    for (let i = 0; i < 6 / STEP && walker.route.length > 0; i++) {
      updateVillager(walker, world, crowd, createRng(1), STEP, villagers, player, TILE);
    }
    expect(Math.floor(walker.x / TILE)).toBe(goal.x);
  });
});
