import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { createPlayer, type Player } from '../entities/player';
import { iceRink, iceSheet, type Rink } from './iceRink';
import { pointOn } from './rinkPaths';
import { roamTiles } from './routine';
import { isWaiting, startSkating, stepSkater, type Body, type Skater } from './skaters';
import { makeTestWorld, TEST_TILE } from './testWorld';

const STEP = 1 / 60;
const S = ISLAND_CONFIG.skating;
const ROWS = [
  ',,,,,,,,,,,,,,,,',
  ',,llllllllllll,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,llllllllllll,,',
  ',,,,,,,,,,,,,,,,',
];

function rink(): Rink {
  const world = makeTestWorld(ROWS);
  const sheet = iceSheet(world);
  const made = sheet && iceRink(sheet, world, roamTiles(world), ISLAND_CONFIG.player, S, TEST_TILE);
  if (!made) throw new Error('no rink');
  return made;
}

function skaterAtEntry(r: Rink): { body: Player & { talking: boolean }; skater: Skater } {
  const body = Object.assign(createPlayer(r.entry, TEST_TILE), { talking: false });
  return { body, skater: startSkating(body) };
}

function steps(
  body: Player & { talking: boolean },
  skater: Skater,
  r: Rink,
  seconds: number,
  leaving = false,
  others: Body[] = [],
  each?: () => void,
): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepSkater(body, skater, r, leaving, others, STEP, S, TEST_TILE);
    each?.();
  }
}

function bodyOf(one: { body: Player; skater: Skater }, r: Rink): Body[] {
  if (one.skater.stage === 'off') return [];
  return [{ x: one.body.x, y: one.body.y, waiting: isWaiting(one.skater, r) }];
}

describe('a villager skating the rink', () => {
  it('goes out onto the loop, round it, and when it is time back in to the bank', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    expect(body.skate).not.toBeNull();
    steps(body, skater, r, 4);
    expect(skater.stage).toBe('round');
    // Round at least a lap, then back in.
    steps(body, skater, r, r.loop.length / (S.villagerTilesPerSecond * TEST_TILE));
    let lastStage = skater.stage;
    steps(body, skater, r, 60, true, [], () => {
      lastStage = skater.stage;
    });
    expect(lastStage).toBe('off');
    expect(body.x).toBeCloseTo((r.entry.x + 0.5) * TEST_TILE);
    expect(body.y).toBeCloseTo((r.entry.y + 0.5) * TEST_TILE);
  });

  it('moves smoothly the whole way: no jumps, no sharp turns, never past cruising speed', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    const cruise = S.villagerTilesPerSecond * TEST_TILE * STEP;
    let previous = { x: 0, y: 0 };
    const each = (): void => {
      const step = { x: body.x - body.previousX, y: body.y - body.previousY };
      expect(Math.hypot(step.x, step.y)).toBeLessThanOrEqual(cruise * 1.02);
      // (The step changes only a little from one to the next, in length or in direction.)
      expect(Math.hypot(step.x - previous.x, step.y - previous.y)).toBeLessThan(cruise * 0.1);
      previous = step;
    };
    steps(body, skater, r, 12, false, [], each);
    steps(body, skater, r, 60, true, [], each);
    expect(skater.stage).toBe('off');
  });

  it('slows to a stop behind someone standing on the loop, never touching them', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    steps(body, skater, r, 4);
    const ahead = pointOn(r.loop, skater.along + 40, true);
    let closest = Infinity;
    steps(body, skater, r, 6, false, [ahead], () => {
      closest = Math.min(closest, Math.hypot(body.x - ahead.x, body.y - ahead.y));
    });
    expect(closest).toBeGreaterThan(10);
    expect(skater.speed).toBe(0);
    expect(body.moving).toBe(false);
    // Out of the way again: off they go.
    steps(body, skater, r, 2);
    expect(body.moving).toBe(true);
  });

  it('coming out, waits for a gap in those going round', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    const merge = pointOn(r.wayIn, r.mergeAt, false);
    steps(body, skater, r, 8, false, [{ ...merge }]);
    expect(skater.stage).toBe('in');
    expect(skater.along).toBeLessThan(r.mergeAt);
    expect(skater.speed).toBe(0);
  });

  it('called back before setting off: stays on the bank', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    steps(body, skater, r, STEP, true);
    expect(skater.stage).toBe('off');
    expect(body.x).toBeCloseTo((r.entry.x + 0.5) * TEST_TILE);
  });

  it('called back on the way out: skates on round and comes back in', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    steps(body, skater, r, 0.5);
    steps(body, skater, r, 60, true);
    expect(skater.stage).toBe('off');
    expect(body.y).toBeCloseTo((r.entry.y + 0.5) * TEST_TILE);
  });

  it('two together never touch, there and back', () => {
    const r = rink();
    const one = skaterAtEntry(r);
    const two = skaterAtEntry(r);
    let closest = Infinity;
    for (let i = 0; i < 70 / STEP; i++) {
      const leaving = i * STEP > 20;
      // The second sets off a little after the first (they queue on the bank); once back on the
      // bank, each walks off (out of the way).
      const twoThere = bodyOf(two, r);
      stepSkater(one.body, one.skater, r, leaving, twoThere, STEP, S, TEST_TILE);
      if (i * STEP > 3) {
        stepSkater(two.body, two.skater, r, leaving, bodyOf(one, r), STEP, S, TEST_TILE);
        if (one.skater.stage !== 'off' && two.skater.stage !== 'off') {
          closest = Math.min(closest, Math.hypot(one.body.x - two.body.x, one.body.y - two.body.y));
        }
      }
    }
    expect(one.skater.stage).toBe('off');
    expect(two.skater.stage).toBe('off');
    expect(closest).toBeGreaterThan(10);
  });

  it('faces the way it glides, and talking, glides to a stop', () => {
    const r = rink();
    const { body, skater } = skaterAtEntry(r);
    steps(body, skater, r, 6);
    const dx = body.x - body.previousX;
    const dy = body.y - body.previousY;
    const way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    expect(body.facing).toBe(way);
    body.talking = true;
    steps(body, skater, r, 4);
    expect(body.moving).toBe(false);
  });
});
