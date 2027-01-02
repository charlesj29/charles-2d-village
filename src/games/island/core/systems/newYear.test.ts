import { describe, expect, it } from 'vitest';
import { toIndex } from '@/shared/engine/grid';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { NOTICE_PAGE_MAX, noticePages } from '../content/notices';
import { createGameState, newYearTonight, stepGame, type GameState } from '../game/gameState';
import { generateValidWorld } from '../generation/testUtils';
import { TileId } from '../world/tiles';
import { gossipFor } from './gossip';
import { NEW_YEAR_WATER, newYearEvening, newYearFireworks } from './newYear';
import { noticesNow } from './noticeBoard';

const SEEDS = [46, 1, 7, 14, 23, ISLAND_CONFIG.generation.authoringSeed];
/** Day 2 is an evening round the well (day 0 a campfire, day 1 the festival). */
const WELL_DAY = 2;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};

const isLake = (state: GameState, x: number, y: number): boolean => {
  const tile = state.world.terrain[toIndex(state.world, x, y)];
  return tile === TileId.LakeWater || tile === TileId.LakeShallow;
};
const STEP: Record<string, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

describe('New Year by the lake', () => {
  it('takes the evenings round the well, never the campfire or the festival, and only at New Year', () => {
    for (let day = 0; day < 9; day++) {
      expect(newYearEvening(true, day, ISLAND_CONFIG)).toBe(day % 3 === WELL_DAY);
      expect(newYearEvening(false, day, ISLAND_CONFIG)).toBe(false);
    }
  });

  it.each(SEEDS)(
    'has a shore for everyone by the dock, and open lake for the fireworks (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), ISLAND_CONFIG);
      const places = state.newYearPlaces;
      expect(places).not.toBeNull();
      if (!places) return;
      const gatherers = state.villagers.filter((v) =>
        ISLAND_CONFIG.villagerDay[v.role].some(([, a]) => a === 'gather'),
      );
      expect(places.shore.length).toBeGreaterThanOrEqual(gatherers.length);
      const seen = new Set<number>();
      for (const spot of places.shore) {
        const i = toIndex(state.world, spot.tile.x, spot.tile.y);
        expect(seen.has(i), 'a spot each').toBe(false);
        seen.add(i);
        expect(state.world.blocked[i]).toBe(0);
        expect(state.world.terrain[i]).not.toBe(TileId.Dock);
        // Facing the water, right at its edge.
        const [dx, dy] = STEP[spot.facing] ?? [0, 0];
        expect(isLake(state, spot.tile.x + dx, spot.tile.y + dy)).toBe(true);
      }
      // Nobody is shut in: with everyone at their spot, each is still reached from the dock's foot.
      const foot = state.routinePlaces.dockWait?.tile ?? state.routinePlaces.dock?.tile;
      expect(foot).toBeDefined();
      if (foot) {
        const w = state.world;
        const stood = new Set(places.shore.map((sp) => toIndex(w, sp.tile.x, sp.tile.y)));
        const reached = new Set([toIndex(w, foot.x, foot.y)]);
        const queue = [foot];
        for (let t = queue.pop(); t; t = queue.pop()) {
          for (const [dx, dy] of Object.values(STEP)) {
            const x = t.x + dx;
            const y = t.y + dy;
            const i = toIndex(w, x, y);
            const open =
              w.blocked[i] === 0 && !stood.has(i) && !state.routinePlaces.dockTiles.has(i);
            if (!reached.has(i) && open && w.terrain[i] !== TileId.LakeWater) {
              reached.add(i);
              queue.push({ x, y });
            }
          }
        }
        for (const spot of places.shore) {
          const beside = Object.values(STEP).some(([dx, dy]) =>
            reached.has(toIndex(w, spot.tile.x + dx, spot.tile.y + dy)),
          );
          expect(beside, JSON.stringify(spot.tile)).toBe(true);
        }
      }
      expect(places.sky.length).toBeGreaterThan(0);
      for (const t of places.sky) {
        for (let dy = 0; dy <= NEW_YEAR_WATER.below; dy++) {
          for (let dx = -NEW_YEAR_WATER.side; dx <= NEW_YEAR_WATER.side; dx++) {
            expect(isLake(state, t.x + dx, t.y + dy), `${t.x + dx},${t.y + dy}`).toBe(true);
          }
        }
      }
    },
  );

  it.each([46, 1])(
    'gathers the village on the lakeshore that evening (seed %i)',
    (seed) => {
      const state = createGameState(generateValidWorld(seed), DRY);
      Object.assign(state, {
        mapId: 'cottage',
        day: WELL_DAY,
        timeOfDay: 0.6,
        newYear: true,
        seasonStart: 'summer',
      });
      expect(newYearTonight(state, DRY)).toBe(true);
      while (state.timeOfDay < 0.8) stepGame(state, 1 / 30, DRY);
      const shore = new Set(
        state.newYearPlaces?.shore.map((s) => `${String(s.tile.x)},${String(s.tile.y)}`),
      );
      const gathered = state.villagers.filter((v) => v.activity === 'gather');
      expect(gathered.length).toBeGreaterThanOrEqual(3);
      for (const v of gathered) {
        const goal = v.errand?.goal;
        expect(goal && shore.has(`${String(goal.x)},${String(goal.y)}`), v.role).toBe(true);
      }
      // Most are there by the time the fireworks go up.
      expect(gathered.filter((v) => v.atErrand).length).toBeGreaterThanOrEqual(gathered.length - 1);
    },
    60000,
  );

  it('leaves the evening round the well alone when it isn\u2019t New Year', () => {
    const state = createGameState(generateValidWorld(46), DRY);
    Object.assign(state, {
      mapId: 'cottage',
      day: WELL_DAY,
      timeOfDay: 0.6,
      // (Summer's is the lanterns': see lakeLanterns.test.ts.)
      seasonStart: 'autumn',
    });
    while (state.timeOfDay < 0.75) stepGame(state, 1 / 30, DRY);
    const { gather, neighbours } = state.routinePlaces;
    const places = [
      ...gather.map((s) => s.tile),
      ...[...(neighbours?.evening.values() ?? [])].map((e) => e.goal),
    ];
    const well = new Set(places.map((t) => `${String(t.x)},${String(t.y)}`));
    for (const v of state.villagers.filter((x) => x.activity === 'gather')) {
      const goal = v.errand?.goal;
      expect(goal && well.has(`${String(goal.x)},${String(goal.y)}`), v.role).toBe(true);
    }
  }, 60000);

  it('sends the fireworks up at the end of a dry evening', () => {
    const show = ISLAND_CONFIG.newYear;
    const mid = (show.show[0] + show.show[1]) / 2;
    expect(newYearFireworks(true, false, mid, show)).toBe(true);
    expect(newYearFireworks(true, true, mid, show)).toBe(false);
    expect(newYearFireworks(false, false, mid, show)).toBe(false);
    expect(newYearFireworks(true, false, 0.5, show)).toBe(false);
  });

  it('is on the notice board and in the gossip, in short lines', () => {
    const base = {
      time: 0.45,
      seasonStart: 'winter' as const,
      raining: false,
      hasBoat: true,
      hasStall: true,
      hasLighthouse: true,
      hasLookout: true,
      newYear: true,
    };
    const tonight = noticesNow({ ...base, day: WELL_DAY }, ISLAND_CONFIG);
    expect(tonight.tonight).toBe('newYear');
    const pages = noticePages(tonight);
    expect(pages.some((p) => p.includes('New Year'))).toBe(true);
    for (const page of [...pages, ...noticePages({ ...tonight, rainCouldStopIt: true })]) {
      expect(page.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    }
    // The day before: tomorrow night.
    const before = noticesNow({ ...base, day: WELL_DAY - 1 }, ISLAND_CONFIG);
    expect(noticePages(before).some((p) => p.includes('Tomorrow night: New Year'))).toBe(true);
    const line = gossipFor({ notices: tonight, phase: 'afternoon', goldenCarp: false }, 0, 0);
    expect(line).toContain('New Year');
  });
});
