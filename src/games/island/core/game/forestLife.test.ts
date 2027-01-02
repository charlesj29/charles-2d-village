import { beforeAll, describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { generateValidWorld } from '../generation/testUtils';
import type { ShyVisitor, Visit } from '../systems/shyVisitor';
import type { World } from '../world/world';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** Dry, and the deer and the hedgehog as soon as they may. */
const WOODS: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
  deer: { ...ISLAND_CONFIG.deer, chance: 1 },
  hedgehog: { ...ISLAND_CONFIG.hedgehog, chance: 1 },
};
const SEEDS = [ISLAND_CONFIG.generation.authoringSeed, 5, 9];
const HOME_SEED = ISLAND_CONFIG.generation.authoringSeed;
const worlds = new Map<number, World>();
beforeAll(() => SEEDS.forEach((seed) => worlds.set(seed, generateValidWorld(seed))));

function island(seed: number, timeOfDay: number, day = 0): GameState {
  const world = worlds.get(seed);
  if (!world) throw new Error('no world');
  const state = createGameState(world, WOODS, 7);
  Object.assign(state, { timeOfDay, day });
  return state;
}

function placePlayer(state: GameState, x: number, y: number): void {
  Object.assign(state.player, { x, y, previousX: x, previousY: y });
}

/** You, standing about nine tiles from one of its dens. */
function waitBy(state: GameState, dens: GameState['forestLife']['deerPlaces']['dens']): void {
  const { world } = state;
  for (const den of dens) {
    for (let turn = 0; turn < 16; turn++) {
      const angle = (turn / 16) * Math.PI * 2;
      const [x, y] = [den.x + Math.cos(angle) * 9 * TILE, den.y + Math.sin(angle) * 9 * TILE];
      const tile = Math.floor(y / TILE) * world.width + Math.floor(x / TILE);
      if (world.blocked[tile] === 0) {
        placePlayer(state, x, y);
        return;
      }
    }
  }
  throw new Error('nowhere to wait');
}

function untilOut(state: GameState, who: ShyVisitor): Visit {
  for (let i = 0; i < 90 / STEP; i++) {
    stepGame(state, STEP, WOODS);
    const { visit } = who;
    if (visit && Math.hypot(visit.x - visit.from.x, visit.y - visit.from.y) > 3 * TILE)
      return visit;
  }
  throw new Error('nobody came');
}

describe('the squirrels', () => {
  it('have homes on every island, and run about on open ground by day', () => {
    for (const seed of SEEDS) {
      const state = island(seed, 0.4);
      const { world } = state;
      const { all } = state.forestLife.squirrels;
      expect(all.length).toBeGreaterThanOrEqual(4);
      const seen = new Set<string>();
      const fastest = WOODS.squirrels.dashTilesPerSecond * TILE * STEP + 1e-6;
      for (let i = 0; i < 60 / STEP; i++) {
        stepGame(state, STEP, WOODS);
        for (const s of all) {
          if (s.mode !== 'ground') {
            seen.add(s.mode);
            continue;
          }
          seen.add(s.pause?.kind ?? (s.hasNut ? 'run with a nut' : 'run'));
          const tile = Math.floor(s.y / TILE) * world.width + Math.floor(s.x / TILE);
          expect(world.blocked[tile]).toBe(0);
          expect(Math.hypot(s.x - s.previousX, s.y - s.previousY)).toBeLessThanOrEqual(fastest);
        }
      }
      for (const what of ['down', 'up', 'leaves', 'dig', 'nibble', 'run', 'run with a nut']) {
        expect(seen).toContain(what);
      }
    }
  });

  it('come and go only by a trunk, all the way into the leaves', () => {
    const state = island(HOME_SEED, 0.4);
    const { all } = state.forestLife.squirrels;
    const before = all.map((s) => ({ mode: s.mode, climbPx: s.climbPx }));
    const allowed = new Set(['leaves>down', 'down>ground', 'down>up', 'ground>up', 'up>leaves']);
    for (let i = 0; i < 60 / STEP; i++) {
      stepGame(state, STEP, WOODS);
      all.forEach((s, id) => {
        const was = before[id];
        if (!was) return;
        if (was.mode !== s.mode) {
          expect(allowed).toContain(`${was.mode}>${s.mode}`);
          if (s.mode === 'leaves') expect(s.climbPx).toBe(s.tree.leavesPx);
        }
        Object.assign(was, { mode: s.mode, climbPx: s.climbPx });
      });
    }
  });

  it('get away from you even when you stand between them and their tree', () => {
    const state = island(HOME_SEED, 0.4);
    let [cornered, gotAway] = [0, 0];
    for (const s of state.forestLife.squirrels.all) {
      const away = (): number => Math.hypot(s.tree.x - s.x, s.tree.y - s.y);
      const foraging = (): boolean => s.mode === 'ground' && s.pause !== null && away() > 2 * TILE;
      for (let i = 0; i < 60 / STEP && !foraging(); i++) stepGame(state, STEP, WOODS);
      const gap = away();
      if (!foraging()) continue;
      const [dx, dy] = [(s.tree.x - s.x) / gap, (s.tree.y - s.y) / gap];
      placePlayer(state, s.x + dx * 1.8 * TILE, s.y + dy * 1.8 * TILE);
      for (let i = 0; i < 2 / STEP; i++) {
        stepGame(state, STEP, WOODS);
        state.forestLife.squirrels.stillSeconds = 0;
      }
      // (Up another tree, or as far off as the trees round it let it.)
      const fromYou = Math.hypot(s.x - state.player.x, s.y - state.player.y);
      if ((s.mode as string) !== 'ground' || fromYou > 2.2 * TILE) gotAway += 1;
      cornered += 1;
    }
    // (One may be in a nook with you across the only way out: it sits tight.)
    expect(cornered).toBeGreaterThan(3);
    expect(gotAway).toBeGreaterThanOrEqual(cornered - 1);
  });

  it('run up a tree from you, and nobody is on the ground at night', () => {
    const state = island(HOME_SEED, 0.4);
    const { all } = state.forestLife.squirrels;
    let caught = 0;
    for (const s of all) {
      for (let i = 0; i < 40 / STEP && s.mode !== 'ground'; i++) stepGame(state, STEP, WOODS);
      if (s.mode !== 'ground') continue;
      // (From the side away from its tree: at the foot of it, see below.)
      placePlayer(state, s.x + (s.tree.x > s.x ? -3 : 3) * TILE, s.y);
      let nearest = Infinity;
      for (let i = 0; i < 4 / STEP && (s.mode as string) !== 'leaves'; i++) {
        stepGame(state, STEP, WOODS);
        state.forestLife.squirrels.stillSeconds = 0;
        if (s.mode === 'ground') {
          nearest = Math.min(nearest, Math.hypot(s.x - state.player.x, s.y - state.player.y));
        }
      }
      expect(s.mode).toBe('leaves');
      expect(nearest).toBeGreaterThan(TILE);
      caught += 1;
    }
    expect(caught).toBeGreaterThan(2);
    state.timeOfDay = 0.8;
    for (let i = 0; i < 15 / STEP; i++) stepGame(state, STEP, WOODS);
    expect(all.every((s) => s.mode === 'leaves')).toBe(true);
  });
});

describe('the shy deer', () => {
  it('comes out at dawn near you, hidden as it comes and goes, and grazes', () => {
    for (const seed of SEEDS) {
      const state = island(seed, 0.18, 1);
      const { deer, deerPlaces } = state.forestLife;
      expect(deerPlaces.dens.length).toBeGreaterThanOrEqual(2);
      waitBy(state, deerPlaces.dens);
      const visit = untilOut(state, deer);
      const kinds = new Set<string>();
      for (let i = 0; i < 90 / STEP && deer.visit === visit; i++) {
        stepGame(state, STEP, WOODS);
        if (visit.pause) kinds.add(visit.pause.kind);
      }
      expect(deer.visit).not.toBe(visit);
      expect(deerPlaces.dens.some((den) => den.x === visit.x && den.y === visit.y)).toBe(true);
      expect(kinds.has('sniff') || kinds.has('look')).toBe(true);
    }
  });

  it('bounds away when you come near', () => {
    const state = island(HOME_SEED, 0.18, 1);
    waitBy(state, state.forestLife.deerPlaces.dens);
    const visit = untilOut(state, state.forestLife.deer);
    placePlayer(state, visit.x + 4 * TILE, visit.y);
    state.forestLife.deer.stillSeconds = 0;
    stepGame(state, STEP, WOODS);
    expect(visit.bolting).toBe(true);
  });
});

describe('the hedgehog', () => {
  it('curls up while you are near, and goes on once you have gone', () => {
    const state = island(HOME_SEED, 0.75, 1);
    const { hedgehog, hedgehogPlaces } = state.forestLife;
    waitBy(state, hedgehogPlaces.dens);
    const visit = untilOut(state, hedgehog);
    const away = { x: state.player.x, y: state.player.y };
    placePlayer(state, visit.x + 1.2 * TILE, visit.y);
    for (let i = 0; i < 5 / STEP; i++) {
      stepGame(state, STEP, WOODS);
      expect(visit.pause?.kind).toBe('curl');
    }
    const at = visit.stridePx;
    placePlayer(state, away.x, away.y);
    for (let i = 0; i < 12 / STEP; i++) stepGame(state, STEP, WOODS);
    expect(visit.pause?.kind).not.toBe('curl');
    expect(visit.stridePx).toBeGreaterThan(at);
  });

  it('sleeps through deep winter, and through the day', () => {
    for (const [time, season] of [
      [0.76, 'winter'],
      [0.4, 'summer'],
    ] as const) {
      const state = island(HOME_SEED, time, 1);
      state.seasonStart = season;
      waitBy(state, state.forestLife.hedgehogPlaces.dens);
      for (let i = 0; i < 30 / STEP; i++) {
        stepGame(state, STEP, WOODS);
        expect(state.forestLife.hedgehog.visit).toBeNull();
      }
    }
  });
});
