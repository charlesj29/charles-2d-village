import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { ISLAND_CONFIG } from '../config';
import { createGameState, stepGame, tapAt } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { getDoorFrontTile } from '../world/world';
import { LANTERN_BODY, lanternFoot, pathLanterns } from './pathLanterns';

const SETTINGS = ISLAND_CONFIG.pathLanterns;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const HOME_SEED = ISLAND_CONFIG.generation.authoringSeed;
const { hitboxWidthPx, hitboxHeightPx } = ISLAND_CONFIG.player;

const apart = (a: TilePoint, b: TilePoint): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

describe.each([HOME_SEED, 7, 12, 46, 1])('the path lanterns of seed %i', (seed) => {
  const world = generateValidWorld(seed);
  const state = createGameState(world, ISLAND_CONFIG);
  const lanterns = state.pathLanterns;

  it('stand between open grass and a path, well apart from each other', () => {
    // (A small village has short lanes: just a couple.)
    expect(lanterns.length).toBeGreaterThan(1);
    for (const { corner, grass } of lanterns) {
      const around = [-1, 0].flatMap((dy) =>
        [-1, 0].map((dx) => toIndex(world, corner.x + dx, corner.y + dy)),
      );
      const paths = around.filter((tile) => world.terrain[tile] === TileId.Path);
      expect(paths).toHaveLength(2);
      for (const { x, y } of grass) {
        const tile = toIndex(world, x, y);
        expect(around).toContain(tile);
        expect(world.terrain[tile]).toBe(TileId.Grass);
        expect(world.blocked[tile]).toBe(0);
      }
      for (const other of lanterns) {
        if (other.corner === corner) continue;
        expect(apart(other.corner, corner)).toBeGreaterThanOrEqual(SETTINGS.spacing);
      }
    }
  });

  it('leave everyone who walks along the middle of the tiles room to pass', () => {
    for (const lantern of lanterns) {
      const foot = lanternFoot(lantern, TILE);
      // (How far it is from the nearest line through the middles of the tiles, each way.)
      const off = (at: number): number => Math.abs((at % TILE) - TILE / 2);
      expect(off(foot.x)).toBeGreaterThanOrEqual((LANTERN_BODY.width + hitboxWidthPx) / 2);
      expect(off(foot.y)).toBeGreaterThanOrEqual((LANTERN_BODY.height + hitboxHeightPx) / 2);
    }
  });

  it('keep off the playground, the doorsteps and the ground they are told to', () => {
    const grass = new Set(lanterns.flatMap((l) => l.grass.map(({ x, y }) => toIndex(world, x, y))));
    for (const tile of state.playmates?.playground ?? []) expect(grass.has(tile)).toBe(false);
    if (world.cabin) {
      const door = getDoorFrontTile(world.cabin);
      expect(grass.has(toIndex(world, door.x, door.y))).toBe(false);
    }
    const kept = pathLanterns(world, grass, SETTINGS).flatMap((lantern) => lantern.grass);
    for (const { x, y } of kept) expect(grass.has(toIndex(world, x, y))).toBe(false);
  });
});

describe('you and a path lantern', () => {
  /** Out on the default island, `away` px to the left of a lantern beside a path that runs down. */
  function besideLantern(away: number) {
    const state = createGameState(generateValidWorld(HOME_SEED), ISLAND_CONFIG);
    const lantern = state.pathLanterns.find(({ grass: [a, b] }) => a?.x === b?.x);
    if (!lantern) throw new Error('no lantern beside a path that runs down');
    const foot = lanternFoot(lantern, TILE);
    Object.assign(state.player, { x: foot.x - away, y: foot.y });
    return { state, foot };
  }

  it('you bump into it', () => {
    const { state, foot } = besideLantern(12);
    state.stick = { dx: 1, dy: 0, run: false, facing: 'right' };
    for (let i = 0; i < 60; i++) stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(state.player.x).toBeGreaterThan(foot.x - 12);
    expect(state.player.x).toBeLessThan(foot.x);
  });

  it('a tap down the path leads you past it', () => {
    const { state, foot } = besideLantern(TILE / 2);
    state.player.y = foot.y - 1.5 * TILE;
    const goal = { x: state.player.x, y: foot.y + 1.5 * TILE };
    tapAt(state, goal, ISLAND_CONFIG);
    for (let i = 0; i < 150; i++) stepGame(state, 1 / 60, ISLAND_CONFIG);
    expect(Math.floor(state.player.y / TILE)).toBe(Math.floor(goal.y / TILE));
  });
});
