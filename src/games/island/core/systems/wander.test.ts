import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import { createPlayer, hitboxAt } from '../entities/player';
import { createVillager, overlaps } from '../entities/villager';
import { areaTiles, makeTestWorld, TEST_TILE } from './testWorld';
import { startTalking, updateVillager, type ReadingSpot } from './wander';

const STEP = 1 / 60;
const HOME = { left: 2, top: 2, right: 7, bottom: 5 };
/** A 10×8 meadow with a rock inside the home area. */
const world = makeTestWorld(
  Array.from({ length: 8 }, () => ',,,,,,,,,,'),
  [{ kind: 'rock', x: 4, y: 3 }],
);

function simulate(seconds: number, setup?: (v: ReturnType<typeof createVillager>) => void) {
  const villager = createVillager(0, 0, { x: 3, y: 4 }, areaTiles(HOME, 10), TEST_TILE);
  setup?.(villager);
  const player = createPlayer({ x: 9, y: 7 }, TEST_TILE);
  const rng = createRng(42);
  const visited = new Set<string>();
  let moved = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const before = { x: villager.x, y: villager.y };
    updateVillager(
      villager,
      world,
      { player, villagers: [villager] },
      rng,
      STEP,
      ISLAND_CONFIG.villagers,
      ISLAND_CONFIG.player,
      TEST_TILE,
    );
    moved += Math.hypot(villager.x - before.x, villager.y - before.y);
    visited.add(
      `${String(Math.floor(villager.x / TEST_TILE))},${String(Math.floor(villager.y / TEST_TILE))}`,
    );
  }
  return { villager, player, visited, moved };
}

describe('villagers wandering', () => {
  it('walk around but never leave their home area or enter blocked tiles', () => {
    const { visited, moved } = simulate(120);
    expect(moved).toBeGreaterThan(5 * TEST_TILE);
    expect(visited.size).toBeGreaterThan(3);
    for (const tile of visited) {
      const [x = -1, y = -1] = tile.split(',').map(Number);
      expect(x >= HOME.left && x <= HOME.right && y >= HOME.top && y <= HOME.bottom, tile).toBe(
        true,
      );
      expect(tile).not.toBe('4,3'); // the rock
    }
  });

  it('never walk into the player', () => {
    const villager = createVillager(0, 0, { x: 3, y: 4 }, areaTiles(HOME, 10), TEST_TILE);
    const player = createPlayer({ x: 4, y: 4 }, TEST_TILE); // right next to it, on its way
    villager.route = [
      { x: 4, y: 4 },
      { x: 5, y: 4 },
    ];
    const rng = createRng(1);
    for (let i = 0; i < 120; i++) {
      updateVillager(
        villager,
        world,
        { player, villagers: [villager] },
        rng,
        STEP,
        ISLAND_CONFIG.villagers,
        ISLAND_CONFIG.player,
        TEST_TILE,
      );
      const size = ISLAND_CONFIG.player;
      expect(
        overlaps(hitboxAt(villager.x, villager.y, size), hitboxAt(player.x, player.y, size)),
      ).toBe(false);
    }
  });

  it('stop and face the player while talking', () => {
    const villager = createVillager(0, 0, { x: 3, y: 4 }, areaTiles(HOME, 10), TEST_TILE);
    villager.route = [{ x: 4, y: 4 }];
    const player = createPlayer({ x: 2, y: 4 }, TEST_TILE);
    player.facing = 'right';
    startTalking(villager, player);
    const x = villager.x;
    updateVillager(
      villager,
      world,
      { player, villagers: [villager] },
      createRng(1),
      STEP,
      ISLAND_CONFIG.villagers,
      ISLAND_CONFIG.player,
      TEST_TILE,
    );
    expect(villager.x).toBe(x);
    expect(villager.facing).toBe('left');
    expect(villager.moving).toBe(false);
  });

  it('walk round each other instead of getting stuck (head-on on the same row)', () => {
    const open = makeTestWorld(Array.from({ length: 8 }, () => ',,,,,,,,,,'));
    const area = { left: 1, top: 2, right: 8, bottom: 5 };
    const a = createVillager(0, 0, { x: 2, y: 3 }, areaTiles(area, 10), TEST_TILE);
    const b = createVillager(1, 1, { x: 7, y: 3 }, areaTiles(area, 10), TEST_TILE);
    a.route = [3, 4, 5, 6].map((x) => ({ x, y: 3 }));
    b.route = [6, 5, 4, 3].map((x) => ({ x, y: 3 }));
    const player = createPlayer({ x: 9, y: 7 }, TEST_TILE);
    const crowd = { player, villagers: [a, b] };
    const rng = createRng(3);
    const size = ISLAND_CONFIG.player;
    const arrived = { a: false, b: false };
    for (let i = 0; i < 20 * 60; i++) {
      for (const v of [a, b]) {
        updateVillager(v, open, crowd, rng, STEP, ISLAND_CONFIG.villagers, size, TEST_TILE);
      }
      expect(overlaps(hitboxAt(a.x, a.y, size), hitboxAt(b.x, b.y, size))).toBe(false);
      arrived.a ||= Math.floor(a.x / TEST_TILE) === 6 && Math.floor(a.y / TEST_TILE) === 3;
      arrived.b ||= Math.floor(b.x / TEST_TILE) === 3 && Math.floor(b.y / TEST_TILE) === 3;
    }
    expect(arrived).toEqual({ a: true, b: true });
  });

  describe('meeting in a lane, the only other way right round the block', () => {
    const W = 16;
    const lanes = makeTestWorld([
      '~'.repeat(W),
      `~${','.repeat(W - 2)}~`,
      ...Array.from({ length: 3 }, () => `~,${'~'.repeat(W - 4)},~`),
      `~${','.repeat(W - 2)}~`,
      '~'.repeat(W),
    ]);
    const home = areaTiles({ left: 1, top: 1, right: W - 2, bottom: 5 }, W);
    const at = (id: number, x: number, to: number) => {
      const villager = createVillager(id, 0, { x, y: 1 }, home, TEST_TILE);
      const step = Math.sign(to - x);
      villager.route = Array.from({ length: Math.abs(to - x) }, (_, i) => ({
        x: x + step * (i + 1),
        y: 1,
      }));
      villager.errand = { goal: { x: to, y: 1 }, facing: 'down', bench: null, goInside: false };
      return villager;
    };
    /** Walks `walkers` until all have arrived (or time's up); the lowest row anyone went down to. */
    const walk = (walkers: ReturnType<typeof at>[], seconds: number) => {
      const player = createPlayer({ x: 0, y: 0 }, TEST_TILE);
      const rng = createRng(3);
      let row = 1;
      for (let i = 0; i < seconds * 60 && walkers.some((v) => v.route.length > 0); i++) {
        for (const v of walkers) {
          const crowd = { player, villagers: walkers };
          const { villagers, player: movement } = ISLAND_CONFIG;
          updateVillager(v, lanes, crowd, rng, STEP, villagers, movement, TEST_TILE);
          row = Math.max(row, Math.floor(v.y / TEST_TILE));
        }
      }
      return row;
    };

    it('squeeze past each other rather than walk the long way', () => {
      const walkers = [at(0, 3, 12), at(1, 12, 3)];
      expect(walk(walkers, 20)).toBe(1);
      expect(walkers.map((v) => Math.floor(v.x / TEST_TILE))).toEqual([12, 3]);
    });

    it('go the long way if somebody just stands there', () => {
      const walker = at(0, 6, 12);
      const standing = at(1, 8, 8);
      standing.atErrand = true;
      expect(walk([walker, standing], 40)).toBe(5);
      expect(Math.floor(walker.x / TEST_TILE)).toBe(12);
    });
  });

  it('now and then stroll to the notice board and stand facing it a while', () => {
    // (The rock stands in for the board; the tile below it is where you read it.)
    const reading: ReadingSpot = {
      fronts: [{ x: 4, y: 4 }],
      facing: 'up',
      chance: 0.5,
      minSeconds: 4,
      maxSeconds: 6,
      bubbleSeconds: 2,
    };
    const villager = createVillager(0, 0, { x: 2, y: 2 }, areaTiles(HOME, 10), TEST_TILE);
    const player = createPlayer({ x: 9, y: 7 }, TEST_TILE);
    const rng = createRng(7);
    let visits = 0;
    let wasReading = false;
    for (let i = 0; i < 300 * 60; i++) {
      updateVillager(
        villager,
        world,
        { player, villagers: [villager] },
        rng,
        STEP,
        ISLAND_CONFIG.villagers,
        ISLAND_CONFIG.player,
        TEST_TILE,
        reading,
      );
      const there =
        villager.route.length === 0 &&
        Math.floor(villager.x / TEST_TILE) === 4 &&
        Math.floor(villager.y / TEST_TILE) === 4;
      if (there && !wasReading) {
        visits++;
        expect(villager.facing).toBe('up');
        expect(villager.bubble?.kind).toBe('dots');
        expect(villager.restTime).toBeGreaterThanOrEqual(reading.minSeconds - STEP);
      }
      wasReading = there;
    }
    expect(visits).toBeGreaterThan(1);
  });
});
