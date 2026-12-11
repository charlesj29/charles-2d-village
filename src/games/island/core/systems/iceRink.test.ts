import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import { hitboxAt } from '../entities/player';
import { isTileBlocked } from '../world/collision';
import { iceRink, iceSheet, isIceAt } from './iceRink';
import { boxHitsBlocked } from './movement';
import { headingOn, pointOn, type Line } from './rinkPaths';
import { roamTiles } from './routine';
import { makeTestWorld, TEST_TILE } from './testWorld';

const SETTINGS = ISLAND_CONFIG.skating;
const HITBOX = ISLAND_CONFIG.player;

// A frozen lake with a brook coming in at the top and a dock on its right.
const ROWS = [
  ',,,,,,,,,,,,,,,,',
  ',,llllllllllll,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLL#,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,lLLLLLLLLLLl,,',
  ',,llllllllllll,,',
  ',,,,,,,,,,,,,,,,',
];

const lakeWorld = () => makeTestWorld(ROWS, [{ kind: 'brook_inlet', x: 6, y: 1 }]);

/** The way's end meets the loop at `along`, heading the way the loop runs. */
function expectMeets(way: Line, end: number, loop: Line, along: number): void {
  const at = pointOn(way, end, false);
  const on = pointOn(loop, along, true);
  expect(Math.hypot(at.x - on.x, at.y - on.y)).toBeLessThan(0.5);
  const a = pointOn(way, end - 2, false);
  const b = pointOn(way, end + 2, false);
  const heading = headingOn(loop, along);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  expect(((b.x - a.x) * heading.x + (b.y - a.y) * heading.y) / length).toBeGreaterThan(0.95);
}

describe('the ice', () => {
  it('covers the lake (where the brook comes in it still runs); the rest is as it was', () => {
    const world = lakeWorld();
    const sheet = iceSheet(world);
    if (!sheet) throw new Error('no ice');
    expect(sheet.ice[toIndex(world, 3, 2)]).toBe(1);
    expect(sheet.ice[toIndex(world, 6, 1)]).toBe(0);
    expect(sheet.ice[toIndex(world, 13, 3)]).toBe(0);
    expect(isTileBlocked(world, 5, 4)).toBe(true);
    expect(isTileBlocked(sheet.world, 5, 4)).toBe(false);
    expect(isTileBlocked(sheet.world, 6, 1)).toBe(true);
    expect(isIceAt(sheet, 5.5 * TEST_TILE, 4.5 * TEST_TILE, TEST_TILE)).toBe(true);
    expect(isIceAt(sheet, 0.5 * TEST_TILE, 0.5 * TEST_TILE, TEST_TILE)).toBe(false);
  });

  it('knows where you can get to on foot without it', () => {
    const sheet = iceSheet(lakeWorld());
    expect(sheet?.onFoot[toIndex(sheet.world, 0, 0)]).toBe(1);
    expect(sheet?.onFoot[toIndex(sheet.world, 5, 4)]).not.toBe(1);
  });

  it('none without a lake', () => {
    expect(iceSheet(makeTestWorld([',,,', ',,,']))).toBeNull();
  });
});

describe('the rink', () => {
  it('is a loop well out on the ice, with a way out to it from the bank', () => {
    const world = lakeWorld();
    const sheet = iceSheet(world);
    if (!sheet) throw new Error('no ice');
    const rink = iceRink(sheet, world, roamTiles(world), HITBOX, SETTINGS, TEST_TILE);
    if (!rink) throw new Error('no rink');
    // Every point of the loop: ice, with ice all round its tile.
    for (const p of rink.loop.points) {
      const tx = Math.floor(p.x / TEST_TILE);
      const ty = Math.floor(p.y / TEST_TILE);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          expect(sheet.ice[toIndex(world, tx + dx, ty + dy)]).toBe(1);
    }
    expect(rink.loop.length).toBeGreaterThan(2 * Math.PI * SETTINGS.minRadiusTiles * TEST_TILE);
    // The entry: open ground beside the ice (not the dock), the ice the way it faces.
    const { entry, facing } = rink;
    expect(world.blocked[toIndex(world, entry.x, entry.y)]).toBe(0);
    expect(sheet.ice[toIndex(world, entry.x, entry.y)]).toBe(0);
    const ahead = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0],
    }[facing];
    expect(sheet.ice[toIndex(world, entry.x + (ahead[0] ?? 0), entry.y + (ahead[1] ?? 0))]).toBe(1);
    // The ways out and back: between the entry's middle and the loop, nothing in the way, and
    // meeting the loop running its way (no sharp turn).
    const middle = { x: (entry.x + 0.5) * TEST_TILE, y: (entry.y + 0.5) * TEST_TILE };
    expect(rink.wayIn.points[0]).toEqual(middle);
    expect(rink.wayOut.points.at(-1)).toEqual(middle);
    expectMeets(rink.wayIn, rink.wayIn.length, rink.loop, rink.join);
    expectMeets(rink.wayOut, 0, rink.loop, rink.leaveAt);
    for (const p of [...rink.wayIn.points, ...rink.wayOut.points]) {
      expect(boxHitsBlocked(sheet.world, hitboxAt(p.x, p.y, HITBOX), TEST_TILE)).toBe(false);
    }
    // The way in runs close by the loop only at its end.
    expect(rink.mergeAt).toBeGreaterThan(0);
    expect(rink.mergeAt).toBeLessThan(rink.wayIn.length);
  });

  it('none on a pond too small to skate round', () => {
    const world = makeTestWorld([',,,,,', ',lll,', ',lLl,', ',lll,', ',,,,,']);
    const sheet = iceSheet(world);
    if (!sheet) throw new Error('no ice');
    expect(iceRink(sheet, world, roamTiles(world), HITBOX, SETTINGS, TEST_TILE)).toBeNull();
  });

  it.each([46, 1, ISLAND_CONFIG.generation.authoringSeed])(
    'fits on the generated islands, quickly (seed %i)',
    (seed) => {
      const world = generateValidWorld(seed);
      const sheet = iceSheet(world);
      if (!sheet) return;
      const started = performance.now();
      const rink = iceRink(sheet, world, roamTiles(world), HITBOX, SETTINGS, TEST_TILE);
      expect(performance.now() - started).toBeLessThan(250);
      expect(rink).not.toBeNull();
    },
  );
});
