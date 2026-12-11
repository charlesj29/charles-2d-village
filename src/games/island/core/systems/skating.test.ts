import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createPlayer, type Player, type Skate } from '../entities/player';
import { PLAYER_FRAMES, playerFrameIndex, updatePlayerAnimation } from './animation';
import type { MovementIntent } from './controls';
import { iceSheet } from './iceRink';
import { glide, stepOntoIce, stepRhythm } from './skating';
import { makeTestWorld, TEST_TILE } from './testWorld';

const STEP = 1 / 60;
const S = ISLAND_CONFIG.skating;
const RIGHT: MovementIntent = { dx: 1, dy: 0, run: false, facing: 'right' };
const STILL: MovementIntent = { dx: 0, dy: 0, run: false, facing: undefined };

// A wide frozen lake: a rocky ledge along the top, grass round the rest.
const ROWS = [
  '^^^^^^^^^^^^^^^^^^^^',
  ',llllllllllllllllll,',
  ',lLLLLLLLLLLLLLLLLl,',
  ',lLLLLLLLLLLLLLLLLl,',
  ',lLLLLLLLLLLLLLLLLl,',
  ',llllllllllllllllll,',
  ',,,,,,,,,,,,,,,,,,,,',
];

function onIce(): { player: Player; skate: Skate; ice: ReturnType<typeof iceSheet> } {
  const world = makeTestWorld(ROWS);
  const ice = iceSheet(world);
  const player = createPlayer({ x: 3, y: 3 }, TEST_TILE);
  const skate = stepOntoIce(STILL, 0);
  player.skate = skate;
  return { player, skate, ice };
}

function run(
  player: Player,
  skate: Skate,
  intent: MovementIntent,
  seconds: number,
  ice: ReturnType<typeof iceSheet>,
): void {
  if (!ice) throw new Error('no ice');
  for (let i = 0; i < seconds / STEP; i++) {
    player.previousX = player.x;
    player.previousY = player.y;
    glide(player, skate, intent, ice.world, STEP, S, ISLAND_CONFIG.player, TEST_TILE);
    updatePlayerAnimation(player, STEP, ISLAND_CONFIG.player, TEST_TILE);
  }
}

describe('gliding on the ice', () => {
  it('carries on the way they walked onto it, at the pace they walked', () => {
    const skate = stepOntoIce(RIGHT, 64);
    expect(skate.vx).toBeCloseTo(64);
    expect(skate.vy).toBe(0);
  });

  it('gets up to speed gradually, never past the top speed', () => {
    const { player, skate, ice } = onIce();
    run(player, skate, RIGHT, 0.1, ice);
    const early = skate.vx;
    run(player, skate, RIGHT, 1.5, ice);
    const top = S.speedTilesPerSecond * TEST_TILE;
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(top * 0.5);
    expect(skate.vx).toBeGreaterThan(top * 0.9);
    expect(skate.vx).toBeLessThanOrEqual(top);
  });

  it('coasts on after letting go, slowing smoothly until it stops', () => {
    const { player, skate, ice } = onIce();
    run(player, skate, RIGHT, 0.8, ice);
    const letGo = player.x;
    const speeds: number[] = [];
    for (let i = 0; i < 120; i++) {
      run(player, skate, STILL, STEP, ice);
      speeds.push(skate.vx);
    }
    // Slowing every step (never a jolt), still going after a second, and well on past where they let go.
    for (let i = 1; i < 60; i++) expect(speeds[i]).toBeLessThan(speeds[i - 1] ?? 0);
    expect(player.x - letGo).toBeGreaterThan(TEST_TILE);
    run(player, skate, STILL, 4, ice);
    expect(skate.vx).toBe(0);
    expect(player.moving).toBe(false);
  });

  it('a bank stops them on that axis (they slide on along it)', () => {
    const { player, skate, ice } = onIce();
    run(player, skate, { dx: 1, dy: -1, run: false, facing: 'up' }, 3, ice);
    // Up against the ledge (stopped that way), still gliding right along it.
    expect(skate.vy).toBe(0);
    expect(skate.vx).toBeGreaterThan(0);
    expect(player.y - ISLAND_CONFIG.player.hitboxHeightPx / 2).toBeCloseTo(TEST_TILE);
  });

  it('pushes while getting going, then pushes and glides by turns (the frames follow)', () => {
    const { player, skate, ice } = onIce();
    run(player, skate, RIGHT, 0.2, ice);
    expect(skate.pushing).toBe(true);
    const frame = playerFrameIndex(player, ISLAND_CONFIG.player);
    expect(frame).toBeGreaterThanOrEqual(PLAYER_FRAMES.skateStart);
    expect(frame).toBeLessThan(PLAYER_FRAMES.skateStart + PLAYER_FRAMES.skateCycleLength);
    // At full speed: some steps push, some glide.
    run(player, skate, RIGHT, 1, ice);
    const seen = new Set<boolean>();
    for (let i = 0; i < 0.9 / STEP; i++) {
      run(player, skate, RIGHT, STEP, ice);
      seen.add(skate.pushing);
    }
    expect([...seen].sort()).toEqual([false, true]);
  });

  it('a stroke is a push with each foot: the blades scrape twice', () => {
    const skate = stepOntoIce(STILL, 0);
    let pushes = 0;
    for (let px = 0; px < S.strokeCyclePx; px += 1) pushes += stepRhythm(skate, 1, true, S);
    expect(pushes).toBe(2);
  });

  it('let go, they show the glide (both feet together)', () => {
    const { player, skate, ice } = onIce();
    run(player, skate, RIGHT, 0.5, ice);
    run(player, skate, STILL, STEP, ice);
    expect(playerFrameIndex(player, ISLAND_CONFIG.player)).toBe(PLAYER_FRAMES.skateGlide);
  });
});
