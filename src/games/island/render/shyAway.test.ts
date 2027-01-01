import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { createGameState } from '../core/game/gameState';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { FROG_SHY, frogLeap } from './frogLeap';
import { createShy, gone, nearestScareTiles, stepShy, type Shy } from './shyAway';

const FRAME = 1 / 60;
const FAR = 20;
const shore = { x: 8, y: 8 };
const water = { x: 8, y: 24 };

function run(shy: Shy, seconds: number, wanted: boolean, nearest: number): void {
  for (let t = 0; t < seconds; t += FRAME) stepShy(shy, FRAME, wanted, nearest, FROG_SHY);
}

function sittingFrog(): Shy {
  const shy = createShy();
  run(shy, 1, true, FAR);
  expect(shy.mode).toBe('out');
  return shy;
}

describe('a shy little animal', () => {
  it('leaves when somebody comes near, and comes back only once they have gone', () => {
    const shy = sittingFrog();
    run(shy, 0.1, true, FROG_SHY.startleTiles - 0.1);
    expect(shy.mode).toBe('leaving');
    run(shy, 30, true, FROG_SHY.calmTiles - 0.1);
    expect(shy.mode).toBe('away');
    run(shy, 1, true, FAR);
    expect(shy.mode).toBe('out');
  });

  it('stays away a while even if they only walked past', () => {
    const shy = sittingFrog();
    run(shy, 0.1, true, 1);
    run(shy, FROG_SHY.awaySeconds, true, FAR);
    expect(shy.mode).toBe('away');
  });

  it('leaves the same way when its weather ends, and waits for the next', () => {
    const shy = sittingFrog();
    run(shy, 0.1, false, FAR);
    expect(shy.mode).toBe('leaving');
    run(shy, 60, false, FAR);
    expect(shy.mode).toBe('away');
  });

  it('never blinks in or out: the frog goes all the way to the water, then a splash', () => {
    const shy = sittingFrog();
    let last = frogLeap(shy, shore, water).frog;
    for (let t = 0; t < 12; t += FRAME) {
      stepShy(shy, FRAME, true, t < 2 ? 1 : FAR, FROG_SHY);
      const { frog, splash } = frogLeap(shy, shore, water);
      if (frog && last) expect(Math.hypot(frog.x - last.x, frog.y - last.y)).toBeLessThan(2);
      // It goes under (and comes up) at the water, with a splash there.
      if ((frog === null) !== (last === null)) {
        const seen = frog ?? last;
        expect(Math.abs((seen?.y ?? 0) - water.y)).toBeLessThan(2);
        expect(seen?.lift).toBeLessThan(2);
        expect(splash).not.toBeNull();
      }
      last = frog;
    }
    expect(shy.mode).toBe('out');
  });

  it('is over the water before even a runner gets to where it sat', () => {
    const shy = sittingFrog();
    const speed = ISLAND_CONFIG.player.runSpeedTilesPerSecond;
    let distance = FROG_SHY.startleTiles + 0.5;
    while (distance > 0.5) {
      stepShy(shy, FRAME, true, distance, FROG_SHY);
      distance -= speed * FRAME;
    }
    expect(gone(shy, FROG_SHY)).toBeGreaterThan(0.5);
  });

  it('minds you, the villagers, the kids and (close by) the animals, but nobody indoors', () => {
    const state = createGameState(loadBakedIsland(), ISLAND_CONFIG);
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const spot = { x: state.player.x + tile, y: state.player.y };
    expect(nearestScareTiles(state, spot.x, spot.y, tile)).toBeLessThanOrEqual(1);
    for (const villager of state.villagers) villager.hidden = true;
    if (state.playmates) state.playmates.kid.hidden = true;
    if (state.playmates?.friend) state.playmates.friend.hidden = true;
    state.mapId = 'cottage';
    expect(nearestScareTiles(state, spot.x, spot.y, tile)).toBeGreaterThan(FROG_SHY.startleTiles);
    const [rabbit] = state.rabbits;
    if (!rabbit) throw new Error('no rabbit');
    Object.assign(rabbit, { x: spot.x + 2 * tile, y: spot.y });
    expect(nearestScareTiles(state, spot.x, spot.y, tile)).toBeGreaterThan(FROG_SHY.startleTiles);
    rabbit.x = spot.x + tile;
    expect(nearestScareTiles(state, spot.x, spot.y, tile)).toBeLessThan(FROG_SHY.startleTiles);
  });
});
