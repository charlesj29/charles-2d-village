import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { NOTICE_PAGE_MAX, noticePages } from '../content/notices';
import { createGameState, noticeFacts, stepGame, type GameState } from '../game/gameState';
import { holdingLanterns, lanternsTonight } from '../game/lakeLanternNight';
import { generateValidWorld } from '../generation/testUtils';
import { isLakeTile } from '../world/tiles';
import { toIndex } from '@/shared/engine/grid';
import { gossipFor } from './gossip';
import { lanternEvening, lanternPose, type LakeLantern } from './lakeLanterns';
import { noticeHeadline, noticesNow } from './noticeBoard';
import { SEASONS, seasonNow } from './seasons';

const SETTINGS = ISLAND_CONFIG.lakeLanterns;
const TILE = ISLAND_CONFIG.map.tileSizePx;
/** The third day: summer's last, for a visit that starts in summer. */
const LANTERN_DAY = 2;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const SEEDS = [ISLAND_CONFIG.generation.authoringSeed, 46, 777];

function evening(seed: number, timeOfDay = 0.6): GameState {
  const state = createGameState(generateValidWorld(seed), DRY);
  Object.assign(state, { mapId: 'cottage', day: LANTERN_DAY, timeOfDay, seasonStart: 'summer' });
  return state;
}
const until = (state: GameState, time: number, each?: () => void): void => {
  while (state.timeOfDay < time) {
    stepGame(state, 1 / 60, DRY);
    each?.();
  }
};
const onLake = (state: GameState, x: number, y: number): boolean => {
  const { world } = state;
  const i = toIndex(world, Math.floor(x / TILE), Math.floor(y / TILE));
  return isLakeTile(world.terrain[i] ?? 0);
};
const poseOf = (l: LakeLantern): ReturnType<typeof lanternPose> => lanternPose(l, l.age, SETTINGS);

describe('lanterns on the lake', () => {
  it('are on the last evening of summer only, whatever season the visit starts in', () => {
    for (const start of SEASONS) {
      for (let day = 0; day < 24; day++) {
        const { season } = seasonNow(day, 0, start, ISLAND_CONFIG.seasons);
        const last = day % ISLAND_CONFIG.seasons.lengthDays === LANTERN_DAY;
        expect(lanternEvening(day, start, ISLAND_CONFIG)).toBe(season === 'summer' && last);
      }
    }
  });

  it('have room on every island with a shore by the dock, apart and off the banks', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const state = createGameState(generateValidWorld(seed), DRY);
      if (!state.newYearPlaces) continue;
      const moorings = state.lakeLanterns?.places.moorings ?? [];
      expect(moorings.length, `seed ${String(seed)}`).toBeGreaterThanOrEqual(8);
      expect(moorings.length).toBeLessThanOrEqual(SETTINGS.most);
      expect(new Set(moorings).size).toBe(moorings.length);
    }
  });

  it.each(SEEDS)(
    'are set one after another by the villagers on the shore, and drift smoothly (seed %i)',
    (seed) => {
      const state = evening(seed);
      const lanterns = state.lakeLanterns;
      expect(lanterns).not.toBeNull();
      if (!lanterns) return;
      expect(lanternsTonight(state, DRY)).toBe(true);
      until(state, SETTINGS.setting[0] - 0.005);
      expect(lanterns.afloat).toHaveLength(0);
      let before = new Map<number, { x: number; y: number }>();
      let newest = 0;
      let mostHeld = 0;
      until(state, 0.9, () => {
        const now = new Map<number, { x: number; y: number }>();
        expect(lanterns.count - newest).toBeLessThanOrEqual(1);
        newest = lanterns.count;
        mostHeld = Math.max(mostHeld, holdingLanterns(state, state.timeOfDay, DRY).size);
        for (const lantern of lanterns.afloat) {
          const pose = poseOf(lantern);
          now.set(lantern.id, pose);
          expect(onLake(state, pose.x, pose.y), JSON.stringify(pose)).toBe(true);
          const last = before.get(lantern.id);
          if (last) expect(Math.hypot(pose.x - last.x, pose.y - last.y)).toBeLessThan(0.6);
        }
        before = now;
      });
      // Those on the shore hold theirs, waiting for their turn.
      expect(mostHeld).toBeGreaterThanOrEqual(3);
      // Nearly all of them out together, with everyone who had their hands free taking a turn.
      expect(lanterns.afloat.length).toBeGreaterThanOrEqual(
        Math.min(lanterns.places.moorings.length, 14),
      );
      expect(lanterns.set.size).toBeGreaterThanOrEqual(3);
      expect(holdingLanterns(state, state.timeOfDay, DRY).size).toBe(0);
      // Each comes to rest at its own place.
      until(state, 0.995);
      const places = lanterns.afloat.map(poseOf).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      expect(new Set(places).size).toBe(places.length);
    },
    60000,
  );

  it('have all burned out before morning, and the next evening there are none', () => {
    const state = evening(SEEDS[0] ?? 0);
    until(state, 0.9);
    expect(state.lakeLanterns?.afloat.length).toBeGreaterThan(0);
    while (state.day === LANTERN_DAY || state.timeOfDay < SETTINGS.hours[1] - 0.01) {
      stepGame(state, 1 / 60, DRY);
    }
    expect(state.lakeLanterns?.afloat).toHaveLength(0);
    until(state, SETTINGS.hours[1] + 0.01);
    expect(state.lakeLanterns?.count).toBe(0);
    expect(lanternsTonight(state, DRY)).toBe(false);
  }, 60000);

  it('go out in the rain, and none are set till it stops', () => {
    const state = evening(SEEDS[0] ?? 0);
    until(state, 0.83);
    const lanterns = state.lakeLanterns;
    expect(lanterns?.afloat.length).toBeGreaterThan(3);
    state.weather.raining = true;
    state.weather.intensity = 1;
    state.weather.timeLeft = 1000;
    until(
      state,
      0.83 + (DRY.rainyDay.reactSeconds + SETTINGS.fadeSeconds + 1) / DRY.dayNight.dayLengthSeconds,
    );
    expect(lanterns?.afloat).toHaveLength(0);
    const { count } = lanterns ?? { count: -1 };
    until(state, 0.88);
    expect(lanterns?.count).toBe(count);
    expect(holdingLanterns(state, 0.86, DRY).size).toBe(0);
  }, 60000);

  it('give way to New Year by the lake', () => {
    const state = evening(SEEDS[0] ?? 0);
    state.newYear = true;
    expect(lanternsTonight(state, DRY)).toBe(false);
    expect(noticesNow(noticeFacts(state, DRY), DRY).tonight).toBe('newYear');
  });

  it('are on the notice board, its poster and in the gossip, in short lines', () => {
    const state = evening(SEEDS[0] ?? 0, 0.45);
    const tonight = noticesNow(noticeFacts(state, DRY), DRY);
    expect(tonight.tonight).toBe('lanterns');
    expect(noticeHeadline(tonight)).toBe('festival');
    const pages = noticePages({ ...tonight, rainCouldStopIt: true });
    expect(pages.some((p) => p.includes('lanterns on the lake'))).toBe(true);
    for (const page of pages) expect(page.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
    const line = gossipFor({ notices: tonight, phase: 'afternoon', goldenCarp: false }, 0, 0);
    expect(line).toContain('lanterns');
    state.day = LANTERN_DAY - 1;
    const before = noticesNow(noticeFacts(state, DRY), DRY);
    expect(noticePages(before).some((p) => p.includes('Tomorrow night: lanterns'))).toBe(true);
  });
});
