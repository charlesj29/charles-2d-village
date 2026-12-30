import { describe, expect, it } from 'vitest';
import { findPath } from '@/shared/engine/pathfinding';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { GOSSIP } from '../content/gossip';
import { ACTIVITY_GREETINGS, VILLAGER_TALKS } from '../content/guidance';
import { MERCHANT_GREETINGS, STALL_COMING_DOWN, STALL_GOING_UP, WARES } from '../content/merchant';
import { NOTICE_PAGE_MAX, noticePages } from '../content/notices';
import { MERCHANT_LOOK } from '../entities/villager';
import {
  boatNow,
  createGameState,
  noticeFacts,
  stepGame,
  tapAt,
  type GameState,
} from '../game/gameState';
import { carriesPack, merchantOf, merchantStallNow } from '../game/merchantStall';
import { generateValidWorld } from '../generation/testUtils';
import { boatDay } from './boat';
import { merchantDay, merchantSeason } from './merchant';
import { noticesNow } from './noticeBoard';
import { SEASONS, type Season } from './seasons';

const STEP = 1 / 30;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const [OPENS] = DRY.merchant.sells;
const LEAVES = DRY.villagerDay.merchant[1]?.[0] ?? 0;
const SEEDS = [4178021422, 46, 1, 7];

/** The first merchant day of a visit that starts in this season. */
const firstDay = (start: Season): number =>
  Array.from({ length: 12 }, (_, d) => d).find((d) => merchantDay(d, start, DRY)) ?? -1;

function stateFor(seed: number, start: Season, day: number, time: number): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  // The player waits indoors (nobody walks round them).
  Object.assign(state, { mapId: 'cottage', day, timeOfDay: time, seasonStart: start });
  return state;
}

function trader(state: GameState) {
  const merchant = merchantOf(state);
  const plan = state.merchant.plan;
  if (!merchant || !plan) throw new Error('no merchant');
  return { merchant, plan };
}

function runTo(state: GameState, time: number, each?: () => void, config = DRY): void {
  while (state.timeOfDay < time) {
    stepGame(state, STEP, config);
    each?.();
  }
}

describe('the merchant\u2019s days', () => {
  it.each(SEASONS)('one boat day in every season but winter (a visit from %s)', (start) => {
    const length = DRY.seasons.lengthDays;
    for (let block = 0; block < 8; block++) {
      const season = SEASONS[(SEASONS.indexOf(start) + block) % SEASONS.length];
      const days = Array.from({ length }, (_, i) => block * length + i).filter((d) =>
        merchantDay(d, start, DRY),
      );
      expect(days.length, `${String(season)}, block ${String(block)}`).toBe(
        season === 'winter' ? 0 : 1,
      );
      for (const day of days) {
        expect(boatDay(day, DRY.boat)).toBe(true);
        expect(merchantSeason(day, start, DRY)).toBe(season);
      }
    }
  });
});

describe('the merchant\u2019s stall', () => {
  it.each(SEEDS)('has open ground all round it, off everyone\u2019s places (seed %i)', (seed) => {
    const state = createGameState(generateValidWorld(seed), DRY);
    const { plan } = trader(state);
    const [left] = plan.stall.tiles;
    const { world } = state;
    for (let y = left.y - 2; y <= left.y + 2; y++) {
      for (let x = left.x - 1; x <= left.x + 2; x++) {
        expect(world.blocked[y * world.width + x], `${String(x)},${String(y)}`).toBe(0);
      }
    }
    const { well, stall, market } = state.routinePlaces;
    const theirs = [well?.tile, stall?.tile, ...(market?.line.map((e) => e.goal) ?? [])];
    for (const t of plan.stall.tiles) {
      expect(theirs.some((o) => o?.x === t.x && o.y === t.y)).toBe(false);
    }
  });

  it('finds room on nearly every island, near enough to be back in time for the boat', () => {
    const seeds = Array.from({ length: 24 }, (_, i) => i + 1);
    const { villagers, dayNight, merchant, visitor } = DRY;
    const secondsBack = (visitor.evening.leaveAt - LEAVES) * dayNight.dayLengthSeconds;
    const reach = secondsBack * villagers.walkSpeedTilesPerSecond * merchant.pace;
    const without = seeds.filter((seed) => {
      const { world, merchant: m } = createGameState(generateValidWorld(seed), DRY);
      if (!m.plan) return true;
      const at = (t: { x: number; y: number }): number => t.y * world.width + t.x;
      const way = findPath(world, at(m.plan.landing.goal), at(m.plan.stall.counter.goal), (i) =>
        world.blocked[i] === 0 ? 1 : Infinity,
      );
      expect(way?.length ?? Infinity, `seed ${String(seed)}`).toBeLessThan(reach);
      return false;
    });
    expect(without.length, `no room on ${without.join(', ')}`).toBeLessThanOrEqual(2);
  }, 60000);
});

describe('a merchant day', () => {
  it.each(SEEDS)(
    'comes ashore, sets up, sells, packs, and leaves on the evening boat (seed %i)',
    (seed) => {
      const state = stateFor(seed, 'summer', firstDay('summer'), 0.25);
      const { merchant, plan } = trader(state);
      runTo(state, 0.29);
      expect(merchant.hidden).toBe(true);
      let openedAt = 0;
      const browsed = new Set<string>();
      const overlaps: string[] = [];
      let most = 0;
      runTo(state, LEAVES + 0.005, () => {
        if (state.merchant.setUp >= 1 && openedAt === 0) openedAt = state.timeOfDay;
        if (!merchantStallNow(state)) return;
        most = Math.max(most, state.merchant.lookers.now.length);
        for (const v of state.villagers) {
          if (v.activity === 'browse' && v.atErrand) browsed.add(v.role);
          const under = plan.stall.tiles.some(
            (t) => Math.floor(v.x / TILE) === t.x && Math.floor(v.y / TILE) === t.y,
          );
          if (under && !v.hidden) overlaps.push(v.role);
        }
      });
      expect(openedAt, 'open in the morning').toBeGreaterThan(0.33);
      expect(openedAt).toBeLessThan(OPENS + 0.02);
      // (Usually three; on a long walk the last one may only get there as it is packed away.)
      expect(browsed.size, `who came to look: ${[...browsed].join(', ')}`).toBeGreaterThan(1);
      expect(most, 'never more than two at the counter').toBeLessThanOrEqual(2);
      expect(overlaps, 'nobody walks through it').toEqual([]);
      runTo(state, LEAVES + 0.015);
      expect(state.merchant.setUp, 'all packed').toBe(0);
      expect(merchant.activity).toBe('leave');
      let boarded: boolean | null = null;
      runTo(state, 0.8, () => {
        if (merchant.hidden) boarded ??= boatNow(state, DRY)?.moored === true;
      });
      expect(boarded, 'aboard the moored boat').toBe(true);
    },
    60000,
  );

  it('carries the pack all the way: no stall before they are there, no pack while it is up', () => {
    const state = stateFor(4178021422, 'summer', firstDay('summer'), 0.29);
    const { merchant, plan } = trader(state);
    const wrong: string[] = [];
    let walked = 0;
    runTo(state, 0.7, () => {
      const atCounter =
        Math.floor(merchant.x / TILE) === plan.stall.counter.goal.x &&
        Math.floor(merchant.y / TILE) === plan.stall.counter.goal.y;
      if (state.merchant.setUp > 0 && !atCounter) wrong.push('a stall by itself');
      if (carriesPack(state, merchant) && merchant.moving) walked += 1;
      if (!merchant.hidden && !atCounter && !carriesPack(state, merchant)) wrong.push('no pack');
    });
    expect(wrong).toEqual([]);
    expect(walked).toBeGreaterThan(0);
  });

  it('waits beside a visitor who is on the landing, and both get aboard', () => {
    // (Every other season's day is a visitor's too.)
    const day = Array.from({ length: 24 }, (_, d) => d).find(
      (d) => merchantDay(d, 'summer', DRY) && d % 4 === 0,
    );
    expect(day).toBeDefined();
    const state = stateFor(4178021422, 'summer', day ?? 0, 0.25);
    const { merchant } = trader(state);
    const visitor = state.villagers.find((v) => v.role === 'visitor');
    runTo(state, 0.45);
    expect(state.merchant.setUp).toBe(1);
    const aboard = new Set<string>();
    runTo(state, 0.76, () => {
      for (const v of [merchant, visitor]) {
        if (v?.hidden && boatNow(state, DRY)?.moored) aboard.add(v.role);
      }
    });
    expect([...aboard].sort()).toEqual(['merchant', 'visitor']);
  }, 60000);

  it('sells in the rain too, but nobody comes to look', () => {
    const state = stateFor(46, 'summer', firstDay('summer'), 0.25);
    Object.assign(state.weather, { raining: true, intensity: 1, timeLeft: 1e9 });
    const wet = { ...DRY, weather: { ...DRY.weather, stopChance: 0 } };
    let browsing = false;
    runTo(
      state,
      0.6,
      () => {
        browsing ||= state.villagers.some((v) => v.activity === 'browse');
      },
      wet,
    );
    expect(state.merchant.setUp).toBe(1);
    expect(browsing).toBe(false);
  }, 60000);

  it('is up already when the visit begins in the middle of it', () => {
    const state = stateFor(46, 'summer', firstDay('summer'), 0.5);
    stepGame(state, STEP, DRY);
    expect(state.merchant.setUp).toBe(1);
    expect(trader(state).merchant.atErrand).toBe(true);
  });

  it('does not come up for nothing when the visit begins at packing time', () => {
    const state = stateFor(46, 'summer', firstDay('summer'), 0.63);
    runTo(state, 0.66);
    expect(trader(state).merchant.hidden).toBe(true);
  });

  it('stays away on other days', () => {
    const state = stateFor(46, 'summer', firstDay('summer') + 1, 0.25);
    const { merchant } = trader(state);
    let seen = false;
    runTo(state, 0.8, () => {
      seen ||= !merchant.hidden || state.merchant.setUp > 0;
    });
    expect(seen).toBe(false);
  }, 60000);
});

describe('the merchant\u2019s words', () => {
  it('fit their boxes', () => {
    const talks = VILLAGER_TALKS[MERCHANT_LOOK]?.flat() ?? [];
    const words = [
      ...Object.values(WARES).flat(),
      ...Object.values(MERCHANT_GREETINGS),
      STALL_GOING_UP,
      STALL_COMING_DOWN,
      GOSSIP.merchantComing,
      GOSSIP.merchantHere,
      ACTIVITY_GREETINGS.browse ?? '',
      ...talks,
    ];
    expect(talks.length).toBeGreaterThan(3);
    for (const line of words) {
      expect(line.length, line).toBeGreaterThan(0);
      expect(line.length, line).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    }
  });

  it('are on the notice board before the day, and on it', () => {
    const day = firstDay('summer');
    const board = (d: number, time: number): string => {
      const state = stateFor(46, 'summer', d, time);
      return noticePages(noticesNow(noticeFacts(state, DRY), DRY)).join('\n');
    };
    expect(board(day - 1, 0.5)).toContain('travelling merchant comes with the boat tomorrow');
    expect(board(day, 0.3)).toContain('Today only: a travelling merchant');
    expect(board(day, 0.7)).not.toContain('Today only');
    for (const page of [board(day - 1, 0.5), board(day, 0.3)].flatMap((b) => b.split('\n'))) {
      expect(page.length, page).toBeLessThan(NOTICE_PAGE_MAX);
    }
  });
});

describe('looking at the stall', () => {
  function atTheStall(): GameState {
    const state = stateFor(4178021422, 'summer', firstDay('summer'), 0.54);
    stepGame(state, STEP, DRY);
    const { plan } = trader(state);
    const [, right] = plan.stall.fronts;
    Object.assign(state, { mapId: 'island' });
    Object.assign(state.player, {
      x: (right.goal.x + 0.5) * TILE,
      y: (right.goal.y + 2.5) * TILE,
      facing: 'down',
    });
    return state;
  }

  it.each([0, 1])('a tap on it (tile %i) walks up and shows the season\u2019s goods', (which) => {
    const state = atTheStall();
    const tile = trader(state).plan.stall.tiles[which];
    if (!tile) return;
    tapAt(state, { x: (tile.x + 0.5) * TILE, y: (tile.y + 0.5) * TILE }, DRY);
    expect(state.autoWalk).not.toBeNull();
    for (let i = 0; i < 200 && !state.dialog; i++) stepGame(state, STEP, DRY);
    expect(state.dialog?.pages).toEqual(WARES.summer);
  });

  it('a tap on the merchant goes round the stall to talk', () => {
    const state = atTheStall();
    const { merchant, plan } = trader(state);
    const { goal } = plan.stall.counter;
    tapAt(state, { x: (goal.x + 0.5) * TILE, y: (goal.y + 0.5) * TILE }, DRY);
    for (let i = 0; i < 400 && !state.dialog; i++) stepGame(state, STEP, DRY);
    expect(merchant.talking).toBe(true);
    expect(state.dialog?.pages.length).toBeGreaterThan(1);
  });

  it('is as solid as a table', () => {
    const state = atTheStall();
    const [, right] = trader(state).plan.stall.tiles;
    state.stick = { dx: 0, dy: -1, run: false, facing: 'up' };
    for (let i = 0; i < 120; i++) stepGame(state, STEP, DRY);
    expect(state.player.y).toBeGreaterThan((right.y + 0.5) * TILE + 4);
  });
});
