import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { ISLAND_CONFIG } from '../config';
import { createPlayer } from '../entities/player';
import { generateValidWorld } from '../generation/testUtils';
import { createBenchBirds, SEAT_PERCH_PX, updateBenchBirds, type BenchBirds } from './benchBirds';
import { benchPlace } from './benchPlace';
import { sitOn, standUp } from './seat';

const TILE = ISLAND_CONFIG.map.tileSizePx;
const STEP = 1 / 30;
const SETTINGS = ISLAND_CONFIG.benchBirds;
const world = generateValidWorld(46);
const bench = world.objects.find((o) => o.kind === 'bench');

function seated(): ReturnType<typeof createPlayer> {
  if (!bench) throw new Error('no bench');
  const player = createPlayer({ x: bench.x, y: bench.y + 1 }, TILE);
  expect(sitOn(player, bench, TILE)).toBe(true);
  return player;
}

function sit(flock: BenchBirds, player: ReturnType<typeof createPlayer>, seconds: number): void {
  const rng = createRng(9);
  for (let i = 0; i < seconds / STEP; i++) {
    updateBenchBirds(flock, benchPlace(world, player, [], TILE), rng, STEP, SETTINGS);
  }
}

describe('sparrows at the bench', () => {
  it('finds the bench you sit on, the ground before it and the seat beside you', () => {
    const player = seated();
    const place = benchPlace(world, player, [], TILE);
    expect(place).not.toBeNull();
    expect(place?.ground.length).toBeGreaterThan(4);
    expect(place?.seat).toHaveLength(1);
    // The ground spots are in front of the bench, below the sitter's feet.
    for (const spot of place?.ground ?? []) expect(spot.y).toBeGreaterThan(player.y);
    expect(benchPlace(world, createPlayer({ x: 1, y: 1 }, TILE), [], TILE)).toBeNull();
  });

  it('come down one after another once you have sat a while', () => {
    const player = seated();
    const flock = createBenchBirds();
    sit(flock, player, SETTINGS.firstAfterSeconds - 0.5);
    expect(flock.birds).toHaveLength(0);
    sit(flock, player, 15);
    expect(flock.birds.length).toBeGreaterThanOrEqual(SETTINGS.count.min);
    expect(flock.birds.length).toBeLessThanOrEqual(SETTINGS.count.max);
    // Landed on the ground (or up on the seat beside you), none still in the air.
    for (const bird of flock.birds) {
      if (bird.flight) continue;
      expect([0, SEAT_PERCH_PX]).toContain(bird.lift);
    }
  });

  it('now and then one hops up onto the seat beside you', () => {
    const player = seated();
    const flock = createBenchBirds();
    const rng = createRng(4);
    let onSeat = false;
    for (let i = 0; i < 120 / STEP && !onSeat; i++) {
      updateBenchBirds(flock, benchPlace(world, player, [], TILE), rng, STEP, SETTINGS);
      onSeat = flock.birds.some((b) => b.onSeat && !b.flight);
    }
    expect(onSeat).toBe(true);
  });

  it('fly off when you stand up', () => {
    const player = seated();
    const flock = createBenchBirds();
    sit(flock, player, 20);
    expect(flock.birds.length).toBeGreaterThan(0);
    standUp(player);
    sit(flock, player, SETTINGS.flySeconds + 0.5);
    expect(flock.birds).toHaveLength(0);
  });
});
