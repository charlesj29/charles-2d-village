import { describe, expect, it } from 'vitest';
import { floodFill, toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../../config';
import { OBJECT_REGISTRY } from '../../world/objects';
import { TileId } from '../../world/tiles';
import { villageTiles } from '../../world/village';
import { getDoorFrontTile, NO_OBJECT, type World, type WorldObject } from '../../world/world';
import { createInitialContext } from '../context';
import { GENERATION_STEPS } from '../pipeline';
import { generateValidWorld, validContext } from '../testUtils';
import { placeNoticeBoard } from './placeNoticeBoard';

const SEEDS = [1, 2, 3, 7, 12, 46, ISLAND_CONFIG.generation.authoringSeed];
const { width: WIDE, height: DEEP } = OBJECT_REGISTRY.notice_board.footprint;

/** Each island is generated once and shared by the tests (generating is the slow part). */
const worlds = new Map<number, World>();
function worldFor(seed: number): World {
  const world = worlds.get(seed) ?? generateValidWorld(seed);
  worlds.set(seed, world);
  return world;
}

function boardOf(world: World): WorldObject {
  const boards = world.objects.filter((o) => o.kind === 'notice_board');
  expect(boards).toHaveLength(1);
  const [board] = boards;
  if (!board) throw new Error('no notice board');
  return board;
}

function wellOf(world: World): WorldObject {
  const well = world.objects.find((o) => o.kind === 'well');
  if (!well) throw new Error('no well');
  return well;
}

describe('the notice board', () => {
  it.each(SEEDS)('stands on grass in the village, its front within reach (seed %i)', (seed) => {
    const world = worldFor(seed);
    const board = boardOf(world);
    if (!world.village || !world.cabin) throw new Error('no village');
    const inside = new Set(villageTiles(world.village, world));
    for (let dx = 0; dx < WIDE; dx++) {
      const i = toIndex(world, board.x + dx, board.y);
      expect(world.terrain[i]).toBe(TileId.Grass);
      expect(inside.has(i)).toBe(true);
    }
    const door = getDoorFrontTile(world.cabin);
    const reached = floodFill(
      world,
      [toIndex(world, door.x, door.y)],
      (i) => world.blocked[i] === 0,
    );
    const front = Array.from({ length: WIDE }, (_, dx) =>
      toIndex(world, board.x + dx, board.y + DEEP),
    );
    expect(front.some((i) => reached[i] === 1)).toBe(true);
  });

  it.each(SEEDS)(
    'keeps a clear tile all round, so it blocks no door, bench or well (seed %i)',
    (seed) => {
      const world = worldFor(seed);
      const board = boardOf(world);
      for (let y = board.y - 1; y <= board.y + DEEP; y++) {
        for (let x = board.x - 1; x <= board.x + WIDE; x++) {
          const object = world.objects[world.occupancy[toIndex(world, x, y)] ?? NO_OBJECT];
          if (!object || object === board) continue;
          expect(OBJECT_REGISTRY[object.kind].blocksMovement).toBe(false);
        }
      }
    },
  );

  it.each(SEEDS)('neither hides the well nor stands behind it (seed %i)', (seed) => {
    const world = worldFor(seed);
    const board = boardOf(world);
    const well = wellOf(world);
    const besideWell = board.x + WIDE <= well.x - 2 || board.x >= well.x + 4;
    const clearOfWell = board.y < well.y - 3 || board.y > well.y + 3;
    expect(besideWell || clearOfWell).toBe(true);
  });

  it('mostly stands near the well (a crowded plaza sends it further into the village)', () => {
    const near = SEEDS.filter((seed) => {
      const world = worldFor(seed);
      const board = boardOf(world);
      const well = wellOf(world);
      const far = Math.max(Math.abs(board.x - well.x), Math.abs(board.y - well.y));
      return far <= ISLAND_CONFIG.noticeBoard.nearWellTiles + WIDE;
    });
    expect(near.length).toBeGreaterThanOrEqual(SEEDS.length - 1);
  });

  it('is the same on the same seed, and needs a village', () => {
    const seed = validContext(2024).seed;
    const steps = GENERATION_STEPS.slice(0, GENERATION_STEPS.indexOf(placeNoticeBoard));
    const before = steps.reduce((c, step) => step(c), createInitialContext(seed, ISLAND_CONFIG));
    const spot = (objects: readonly WorldObject[]): unknown => {
      const board = objects.find((o) => o.kind === 'notice_board');
      return board && { x: board.x, y: board.y };
    };
    expect(spot(placeNoticeBoard(before).objects)).toBeDefined();
    expect(spot(placeNoticeBoard(before).objects)).toEqual(spot(placeNoticeBoard(before).objects));
    const villageless = { ...before, village: null };
    expect(placeNoticeBoard(villageless)).toBe(villageless);
  });
});
