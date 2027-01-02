import { describe, expect, it } from 'vitest';
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { SITTING_TOGETHER } from '../content/cottage';
import { EASEL_PAGES, flockLines, PICKINGS } from '../content/daysOut';
import { ACTIVITY_GREETINGS } from '../content/guidance';
import { NOTICE_PAGE_MAX } from '../content/notices';
import type { Villager } from '../entities/villager';
import { generateValidWorld } from '../generation/testUtils';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { dayOutTiles, type DayOutPlaces } from '../systems/dayOutPlaces';
import { isSeaTile } from '../world/tiles';
import { ACTIVITY_OF, easelStage, outThere, tripsToday } from './daysOut';
import { whereIs } from './favourWay';
import { createGameState, stepGame, type GameState } from './gameState';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, stopChance: 0, rainingOnArrival: 0 },
};
const HOME = ISLAND_CONFIG.generation.authoringSeed;
const { trips } = DRY.daysOut;
/** Days of the round: who is at the beach, up at the lookout, in the woods. */
const [BEACH_DAY, PAINTING_DAY, WOODS_DAY] = [0, 1, 2];
const MORNING = 0.38;
/** Seconds of rain before the village takes it for a shower. */
const RAIN_NOTICED = 10;

function morning(seed: number, day: number, season: GameState['seasonStart']): GameState {
  const state = createGameState(generateValidWorld(seed), DRY, 7);
  Object.assign(state, { seasonStart: season, timeOfDay: MORNING, day });
  return state;
}
/** You keep still, and press something now and then (or the idle tour starts). */
function until(state: GameState, time: number, each?: () => void): void {
  for (let i = 0; state.timeOfDay < time; i++) {
    stepGame(state, STEP, DRY);
    each?.();
  }
}
function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  stepGame(state, STEP, DRY);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
}
function standAt(state: GameState, tile: TilePoint, facing: string): void {
  const at = { x: (tile.x + 0.5) * TILE, y: (tile.y + 0.5) * TILE };
  Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing, sitting: null });
  Object.assign(state, { dialog: null });
  stepGame(state, STEP, DRY);
}
const places = (state: GameState): DayOutPlaces => state.daysOut.places;
const byRole = (state: GameState, role: string): Villager => {
  const found = state.villagers.find((v) => v.role === role);
  if (!found) throw new Error(`no ${role}`);
  return found;
};

describe('the places for a day out', () => {
  it.each([HOME, 1, 7, 25, 46, 81])('are open ground, each thing on its own (seed %i)', (seed) => {
    const state = morning(seed, 0, 'summer');
    const { lookout, woods, beach, meadow } = places(state);
    expect([lookout, beach, meadow].every(Boolean)).toBe(true);
    expect(woods.length).toBeGreaterThanOrEqual(DRY.daysOut.fewestPatches);
    const { world } = state;
    const roam = state.villagers[0]?.roam ?? new Set<number>();
    for (const tile of dayOutTiles(places(state))) {
      const i = toIndex(world, tile.x, tile.y);
      expect(world.blocked[i], JSON.stringify(tile)).toBe(0);
      expect(roam.has(i), JSON.stringify(tile)).toBe(true);
    }
    for (const { x, y } of beach?.swim?.way.slice(1, -1) ?? []) {
      const t = world.terrain[toIndex(world, Math.round(x), Math.round(y))] ?? 0;
      expect(isSeaTile(t)).toBe(true);
    }
  });

  it('are the same every time', () => {
    const [a, b] = [morning(46, 0, 'summer'), morning(46, 0, 'summer')];
    expect(places(a)).toEqual(places(b));
  });
});

describe('a day out', () => {
  it.each([
    [HOME, 0, 'summer'],
    [HOME, 1, 'summer'],
    [HOME, 2, 'summer'],
    [46, 1, 'winter'],
    [7, 3, 'spring'],
  ] as const)(
    'they get there, stay a while, and are home for the evening (seed %i, day %i)',
    (seed, day, season) => {
      const state = morning(seed, day, season);
      const there = new Map<string, number>();
      until(state, 0.74, () => {
        for (const { to, who } of trips[day] ?? []) {
          for (const role of who) {
            const v = byRole(state, role);
            const out = v.activity === ACTIVITY_OF[to] && outThere(state, role) !== null;
            if (out) there.set(`${to} ${role}`, (there.get(`${to} ${role}`) ?? 0) + STEP);
          }
        }
      });
      for (const { to, who } of trips[day] ?? []) {
        for (const role of who)
          expect(there.get(`${to} ${role}`) ?? 0, `${to} ${role}`).toBeGreaterThan(8);
      }
      until(state, 0.78);
      expect(state.daysOut.trips.size).toBe(0);
      const away = new Set<string>([...Object.values(ACTIVITY_OF), 'stroll']);
      expect(state.villagers.filter((v) => away.has(v.activity))).toEqual([]);
      expect(state.daysOut.swimmers.size).toBe(0);
    },
  );

  it('nobody misses tea at Hana’s or dinner at Old Tom’s for it', () => {
    trips.forEach((today, day) => {
      const calls = [
        ...(DRY.teaHouse.callers[day % 2] ?? []),
        ...(DRY.farmhouse.dinners[day % 2] ?? []),
      ];
      for (const { who, during } of today) {
        for (const call of calls.filter(({ role }) => (who as string[]).includes(role))) {
          expect(during[0], `${call.role} on day ${String(day)}`).toBeGreaterThan(call.during[1]);
        }
      }
    });
  });

  it('rain sends them home, and takes nobody by surprise in the sea', () => {
    const state = morning(HOME, BEACH_DAY, 'summer');
    until(state, 0.6, () => {
      if (state.daysOut.swimmers.size > 0 && state.timeOfDay > 0.45) state.weather.raining = true;
    });
    for (let i = 0; i < RAIN_NOTICED / STEP; i++) stepGame(state, STEP, DRY);
    expect(state.daysOut.trips.size).toBe(0);
    expect(state.daysOut.swimmers.size).toBe(0);
    for (const role of ['mother', 'father']) expect(byRole(state, role).activity).not.toBe('beach');
  });

  it('nobody goes when it is switched off', () => {
    const off: IslandConfig = { ...DRY, daysOut: { ...DRY.daysOut, enabled: false } };
    const state = createGameState(generateValidWorld(46), off, 7);
    Object.assign(state, { timeOfDay: 0.45 });
    for (let i = 0; i < 600; i++) stepGame(state, STEP, off);
    expect(state.daysOut.trips.size).toBe(0);
    expect(state.flock).toEqual([]);
    expect(tripsToday(state, 0.3, off)).toEqual([]);
  });
});

describe('a swim', () => {
  it('goes in and comes out at the same place, one at a time, and only in summer', () => {
    const state = morning(HOME, BEACH_DAY, 'summer');
    const shore = places(state).beach?.swim?.shore.goal;
    if (!shore) throw new Error('nowhere to swim');
    let most = 0;
    let deepest = 0;
    let inNow: number | null = null;
    let swims = 0;
    until(state, 0.62, () => {
      const [swimmer] = state.daysOut.swimmers;
      most = Math.max(most, state.daysOut.swimmers.size);
      deepest = Math.max(deepest, swimmer?.[1].depth ?? 0);
      if (swimmer && inNow === null) swims += 1;
      if (!swimmer && inNow !== null) {
        const out = state.villagers.find((v) => v.id === inNow);
        expect(
          Math.hypot((out?.x ?? 0) / TILE - shore.x - 0.5, (out?.y ?? 0) / TILE - shore.y - 0.5),
        ).toBeLessThan(0.2);
      }
      inNow = swimmer?.[0] ?? null;
      // (Whoever is looking for them is sent to the beach, not into the sea.)
      if (swimmer) {
        const role = state.villagers.find((v) => v.id === swimmer[0])?.role;
        if (role === 'mother') expect(whereIs(state, role, DRY).tile).toEqual(shore);
      }
    });
    expect(swims).toBeGreaterThan(0);
    expect(most).toBe(1);
    expect(deepest).toBe(1);

    const winter = morning(HOME, BEACH_DAY, 'winter');
    until(winter, 0.62, () => {
      expect(winter.daysOut.swimmers.size).toBe(0);
      expect(winter.daysOut.parasols).toBe(false);
    });
  });
});

describe('what there is for you', () => {
  it('a place on the rug, a word now and then, and the picture coming along', () => {
    const state = morning(HOME, PAINTING_DAY, 'summer');
    const { lookout } = places(state);
    if (!lookout) throw new Error('no lookout');
    until(state, 0.5);
    press(state);
    until(state, 0.54);
    expect(state.daysOut.easel).toBe(true);
    const beside = { x: lookout.easel.x, y: lookout.easel.y + 1 };
    standAt(state, beside, 'up');
    expect(state.interactTarget?.kind).toBe('easel');
    expect(state.interactTarget?.pages).toEqual([EASEL_PAGES[easelStage(state.daysOut.painted)]]);
    standAt(state, { x: lookout.yours.x, y: lookout.yours.y + 1 }, 'up');
    expect(state.interactTarget?.kind).toBe('ground');
    press(state);
    expect(state.player.sitting?.onGround).toBe(true);
    const mate = state.villagers.find((v) => v.activity === 'paint' && v.sitting);
    expect(mate).toBeDefined();
    for (let i = 0; i < (DRY.company.firstAfterSeconds + 1) / STEP; i++) stepGame(state, STEP, DRY);
    expect(SITTING_TOGETHER.easel.day).toContain(state.dialog?.pages[0]);
    // They go home; the rug stays under you until you are up and well away.
    until(state, 0.66);
    expect(state.daysOut.easel).toBe(true);
    Object.assign(state, { dialog: null });
    press(state);
    expect(state.player.sitting).toBeNull();
    standAt(state, state.world.spawn, 'down');
    stepGame(state, STEP, DRY);
    expect(state.daysOut.easel).toBe(false);
  });

  it('a towel beside theirs', () => {
    const state = morning(HOME, BEACH_DAY, 'summer');
    const sun = places(state).beach?.sun;
    if (!sun) throw new Error('no towels');
    until(state, 0.4);
    expect(state.daysOut.parasols).toBe(true);
    standAt(state, { x: sun.yours.x, y: sun.yours.y + 1 }, 'up');
    press(state);
    expect(state.player.sitting?.onGround).toBe(true);
    expect(state.player.facing).toBe(sun.facing);
  });

  it.each(['spring', 'summer', 'autumn', 'winter'] as const)(
    'something to pick in the woods, each once a day (%s)',
    (season) => {
      const state = morning(HOME, WOODS_DAY, season);
      const { woods } = places(state);
      const read: string[] = [];
      for (const { from } of woods) {
        standAt(state, from.goal, from.facing);
        expect(state.interactTarget?.kind).toBe('patch');
        press(state);
        read.push(...(state.dialog?.pages ?? []));
        standAt(state, from.goal, from.facing);
        expect(state.interactTarget?.kind).not.toBe('patch');
      }
      expect(read).toHaveLength(woods.length + 1);
      const known = Object.values(PICKINGS).flatMap(({ lines, last }) => [...lines, last]);
      for (const line of read) expect(known).toContain(line);
      state.day += 1;
      stepGame(state, STEP, DRY);
      expect(state.daysOut.picked.size).toBe(0);
    },
  );
});

describe('the flock', () => {
  it.each([HOME, 7])('keeps to its meadow, apart, and sleeps under its tree (seed %i)', (seed) => {
    const state = morning(seed, 0, 'summer');
    const field = new Set(places(state).meadow?.field);
    expect(state.flock).toHaveLength(DRY.daysOut.sheep);
    expect(new Set([...state.animals, ...state.flock].map((a) => a.id)).size).toBe(
      state.animals.length + state.flock.length,
    );
    until(state, 0.6, () => {
      for (const a of state.flock) {
        expect(
          field.has(toIndex(state.world, Math.floor(a.x / TILE), Math.floor(a.y / TILE))),
        ).toBe(true);
      }
    });
    Object.assign(state, { timeOfDay: 0.9 });
    until(state, 0.995);
    expect(state.flock.map((a) => a.pose)).toEqual(state.flock.map(() => 'sleep'));
    for (const a of state.flock) {
      for (const b of state.flock) {
        if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(TILE);
      }
    }
  });

  it('likes a stroke', () => {
    const state = morning(HOME, 0, 'summer');
    const [sheep] = state.flock;
    if (!sheep) throw new Error('no sheep');
    Object.assign(sheep, { target: null, restTime: 60 });
    const at = { x: sheep.x, y: sheep.y + 15 };
    Object.assign(state.player, { ...at, previousX: at.x, previousY: at.y, facing: 'up' });
    stepGame(state, STEP, DRY);
    expect(state.interactTarget?.kind).toBe('animal');
    press(state);
    expect(state.dialog?.pages).toEqual(flockLines(sheep.id));
    expect(state.petting.hearts?.who).toBe('sheep');
  });
});

describe('the words', () => {
  it('there is a hello for every one of them, and the board names who is out', () => {
    for (const activity of [...Object.values(ACTIVITY_OF), 'stroll']) {
      expect(ACTIVITY_GREETINGS[activity], activity).toBeTruthy();
    }
    const state = morning(HOME, BEACH_DAY, 'summer');
    expect(tripsToday(state, 0.3, DRY).map(({ to }) => to)).toEqual(['beach', 'meadow']);
    expect(tripsToday(state, 0.9, DRY)).toEqual([]);
    const board = state.world.objects.find((o) => o.kind === 'notice_board');
    if (!board) throw new Error('no board');
    standAt(state, { x: board.x, y: board.y + 1 }, 'up');
    const pages = state.interactTarget?.pages ?? [];
    expect(pages.some((page) => page.startsWith('Out today: Rosa and Bruno on the beach'))).toBe(
      true,
    );
    for (const page of pages) expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
  });
});
