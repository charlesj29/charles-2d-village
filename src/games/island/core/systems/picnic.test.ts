import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { createGameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { BLANKET_TILES, onBlanket, PICNICKERS, picnicPlace, picnicTiles } from './picnic';
import { roamTiles } from './routine';
import { makeTestWorld } from './testWorld';

const NOWHERE: ReadonlySet<number> = new Set();
const meadow = Array.from({ length: 11 }, () => ','.repeat(11));
const well = { x: 5, y: 5 };

describe('where the picnic is', () => {
  it('has a place for each of them down the sides, facing in, and yours at the top', () => {
    const world = makeTestWorld(meadow);
    const picnic = picnicPlace(world, roamTiles(world), well, NOWHERE);
    if (!picnic) throw new Error('no picnic');
    const { blanket, second, seats, yours } = picnic;
    expect(seats).toHaveLength(PICNICKERS.length);
    const places = [...seats.map((s) => s.goal), yours];
    expect(new Set(places.map((p) => `${String(p.x)},${String(p.y)}`)).size).toBe(places.length);
    for (const place of places) expect(picnicTiles(picnic)).toContainEqual(place);
    // (The first four are on yours; the others have a blanket of their own beside it.)
    expect(seats.slice(0, 4).every((s) => onBlanket(picnic, s.goal))).toBe(true);
    expect(second).not.toBeNull();
    for (const seat of seats) {
      const left = onBlanket(picnic, seat.goal) ? blanket.x : second?.x;
      const across = seat.goal.x === (left ?? 0) + 1;
      expect(seat.facing).toBe(across ? 'down' : seat.goal.x === left ? 'right' : 'left');
      expect(seat.onGround).toBe(true);
    }
    expect(yours).toEqual({ x: blanket.x + 1, y: blanket.y });
  });

  it('keeps off the places it is told to, and is left out where there is no room', () => {
    const world = makeTestWorld(meadow);
    const roam = roamTiles(world);
    const first = picnicPlace(world, roam, well, NOWHERE);
    if (!first) throw new Error('no picnic');
    const middle = toIndex(world, first.blanket.x + 1, first.blanket.y + 1);
    expect(picnicPlace(world, roam, well, new Set([middle]))?.blanket).not.toEqual(first.blanket);
    expect(picnicPlace(world, roam, well, roam)).toBeNull();
  });

  it.each([ISLAND_CONFIG.generation.authoringSeed, 1, 46, 100])(
    'is on open grass with room all round on a real island (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const { picnic } = createGameState(world, ISLAND_CONFIG, 7);
      if (!picnic) throw new Error('no picnic');
      for (let dy = -1; dy <= BLANKET_TILES; dy++) {
        for (let dx = -1; dx <= BLANKET_TILES; dx++) {
          const i = toIndex(world, picnic.blanket.x + dx, picnic.blanket.y + dy);
          expect([world.blocked[i], world.terrain[i]]).toEqual([0, TileId.Grass]);
        }
      }
    },
  );
});
