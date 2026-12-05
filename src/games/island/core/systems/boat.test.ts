import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { createGameState, stepGame } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { isWalkableTile, TileId } from '../world/tiles';
import { boatAt, boatDay, boatVisit, cratesAt } from './boat';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const BOAT = ISLAND_CONFIG.boat;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [46, 1, 7, 12, 23, ISLAND_CONFIG.generation.authoringSeed];

describe('the boat', () => {
  it.each(SEEDS)('sails on lake water and moors beside the dock (seed %i)', (seed) => {
    const state = createGameState(generateValidWorld(seed), DRY);
    const { world, boat } = state;
    expect(boat).not.toBeNull();
    if (!boat) return;
    const terrain = (t: { x: number; y: number }): number | undefined =>
      world.terrain[toIndex(world, t.x, t.y)];
    const lake = [TileId.LakeWater, TileId.LakeShallow] as number[];
    // Every tile on its way in is water.
    const steps = Math.max(
      Math.abs(boat.from.x - boat.moor.x),
      Math.abs(boat.from.y - boat.moor.y),
    );
    for (let i = 0; i <= steps; i++) {
      const t = {
        x: boat.moor.x + Math.sign(boat.from.x - boat.moor.x) * i,
        y: boat.moor.y + Math.sign(boat.from.y - boat.moor.y) * i,
      };
      expect(lake).toContain(terrain(t));
    }
    const beside = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ].some(
      ([dx = 0, dy = 0]) => terrain({ x: boat.moor.x + dx, y: boat.moor.y + dy }) === TileId.Dock,
    );
    expect(beside).toBe(true);
  });

  it.each(SEEDS)(
    "the shore spots are open, apart, off the paths and the fisher's wait (seed %i)",
    (seed) => {
      const state = createGameState(generateValidWorld(seed), DRY);
      const { world, boat } = state;
      if (!boat) throw new Error('no boat');
      const spots = [
        boat.meet.goal,
        ...(boat.meetElse ? [boat.meetElse.goal] : []),
        ...boat.crates,
        ...(boat.watch ? [boat.watch.tile] : []),
      ];
      const keys = new Set(spots.map((t) => `${String(t.x)},${String(t.y)}`));
      expect(keys.size).toBe(spots.length);
      const wait = state.routinePlaces.dockWait?.tile;
      for (const t of spots) {
        const i = toIndex(world, t.x, t.y);
        expect(world.blocked[i]).toBe(0);
        expect(isWalkableTile(world.terrain[i] ?? 0)).toBe(true);
        expect(world.terrain[i]).not.toBe(TileId.Path);
        expect(world.terrain[i]).not.toBe(TileId.Dock);
        if (wait) expect(t.x === wait.x && t.y === wait.y).toBe(false);
      }
    },
  );

  it('comes in, moors, sets the crates down one at a time and sails off again', () => {
    const state = createGameState(generateValidWorld(46), DRY);
    const boat = state.boat;
    if (!boat) throw new Error('no boat');
    expect(boatAt(BOAT.arriveAt - 0.01, boat, BOAT)).toBeNull();
    const coming = boatAt((BOAT.arriveAt + BOAT.mooredAt) / 2, boat, BOAT);
    expect(coming?.moored).toBe(false);
    expect(coming?.facing).toBe(boat.heading);
    expect(boatAt(BOAT.mooredAt + 0.01, boat, BOAT)).toMatchObject({ ...boat.moor, moored: true });
    const going = boatAt((BOAT.leaveAt + BOAT.goneAt) / 2, boat, BOAT);
    expect(going?.moored).toBe(false);
    expect(going?.facing).not.toBe(boat.heading);
    expect(boatAt(BOAT.goneAt, boat, BOAT)).toBeNull();
    expect(cratesAt(BOAT.mooredAt, boat, BOAT)).toBe(0);
    expect(cratesAt(BOAT.mooredAt + BOAT.crateEvery * 1.5, boat, BOAT)).toBe(1);
    expect(cratesAt(BOAT.leaveAt, boat, BOAT)).toBe(boat.crates.length);
    expect(cratesAt(BOAT.cratesGoneAt, boat, BOAT)).toBe(0);
  });

  it('sends the keeper to the other spot while the player stands on hers', () => {
    const state = createGameState(generateValidWorld(46), DRY);
    const boat = state.boat;
    if (!boat?.meetElse) throw new Error('no second spot');
    const day = [0, 1, 2, 3].find((d) => boatDay(d, BOAT)) ?? 0;
    const middle = (BOAT.meet[0] + BOAT.meet[1]) / 2;
    expect(boatVisit(day, middle, boat, BOAT, boat.meet.goal)).toBe(boat.meetElse);
    expect(boatVisit(day, middle, boat, BOAT, { x: 0, y: 0 })).toBe(boat.meet);
  });

  it('comes on its days only, and the keeper meets it then', () => {
    const state = createGameState(generateValidWorld(46), DRY);
    const days = Array.from({ length: 6 }, (_, d) => d).filter((d) => boatDay(d, BOAT));
    expect(days.length).toBeGreaterThan(0);
    expect(days.length).toBeLessThan(6);
    const middle = (BOAT.meet[0] + BOAT.meet[1]) / 2;
    expect(boatVisit(days[0] ?? 0, middle, state.boat, BOAT)).toBe(state.boat?.meet);
    expect(boatVisit(days[0] ?? 0, BOAT.meet[1], state.boat, BOAT)).toBeNull();
    const other = [0, 1, 2, 3].find((d) => !boatDay(d, BOAT)) ?? 1;
    expect(boatVisit(other, middle, state.boat, BOAT)).toBeNull();
  });

  it.each([46, 1, ISLAND_CONFIG.generation.authoringSeed])(
    'the keeper walks down to the dock and stands facing the boat (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), DRY);
      const day = [0, 1, 2, 3].find((d) => boatDay(d, BOAT)) ?? 0;
      Object.assign(state, { mapId: 'cottage', timeOfDay: BOAT.arriveAt, day });
      const keeper = state.villagers.find((v) => v.role === 'keeper');
      const boat = state.boat;
      if (!keeper || !boat) throw new Error('no keeper or boat');
      let met = false;
      while (state.timeOfDay < BOAT.meet[1] - 0.005) {
        stepGame(state, STEP, DRY);
        const there =
          Math.floor(keeper.x / TILE) === boat.meet.goal.x &&
          Math.floor(keeper.y / TILE) === boat.meet.goal.y;
        if (keeper.activity === 'boat' && keeper.atErrand && there) {
          met = true;
          expect(keeper.facing).toBe(boat.meet.facing);
        }
      }
      expect(met).toBe(true);
      // And back to her day once it has gone.
      while (state.timeOfDay < BOAT.goneAt) stepGame(state, STEP, DRY);
      expect(keeper.activity).not.toBe('boat');
    },
  );
});
