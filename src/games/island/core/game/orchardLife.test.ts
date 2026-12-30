import { describe, expect, it } from 'vitest';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG, type IslandConfig } from '../config';
import { APPLE_LINES, APPLE_RANCHER } from '../content/noticing';
import {
  APPLE_ENOUGH,
  APPLE_HANDS_FULL,
  APPLE_PICKED,
  APPLE_TREE_LOOK,
  HIVE_ASLEEP,
  HIVE_LOOK,
  HIVE_RAIN,
} from '../content/orchard';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { ISLAND_KEY_BINDINGS } from '../systems/controls';
import { createDeeds, deedLine, noticedDeed, pickedApple } from '../systems/noticing';
import type { Season } from '../systems/seasons';
import { loadBakedIsland } from '../world/bakedIsland';
import type { ObjectKind } from '../world/objects';
import { createGameState, stepGame, type GameState } from './gameState';
import { orchardPages } from './orchardLife';

const STEP = 1 / 60;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const DRY: IslandConfig = {
  ...ISLAND_CONFIG,
  weather: { ...ISLAND_CONFIG.weather, startChance: 0, rainingOnArrival: 0 },
};
const wait = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / STEP; i++) stepGame(state, STEP, DRY);
};
function press(state: GameState): void {
  pressKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  wait(state, 0.05);
  releaseKey(state.input, ISLAND_KEY_BINDINGS, 'Space');
  wait(state, 0.05);
}
/** Below a tree or a hive on the home island, facing it. */
function below(kind: ObjectKind, season: Season, timeOfDay = 0.45): GameState {
  const state = createGameState(loadBakedIsland(), DRY);
  Object.assign(state, { timeOfDay, seasonStart: season, day: 0 });
  const thing = state.world.objects.find((o) => o.kind === kind);
  if (!thing) throw new Error(`no ${kind}`);
  const spot = { x: (thing.x + 0.5) * TILE, y: (thing.y + 1.5) * TILE };
  Object.assign(state.player, { ...spot, previousX: spot.x, previousY: spot.y, facing: 'up' });
  wait(state, STEP);
  return state;
}

describe('the apple trees', () => {
  it('give you a ripe apple in autumn, one at a time, and you eat it as you go', () => {
    const state = below('tree_apple', 'autumn');
    press(state);
    expect(state.dialog?.pages).toEqual([APPLE_PICKED[0]]);
    expect(state.orchard.appleSeconds).toBeGreaterThan(0);
    press(state);
    expect(state.dialog).toBeNull();
    press(state);
    expect(state.dialog?.pages).toEqual([APPLE_ENOUGH]);
    expect(state.orchard.picked).toBe(1);
    press(state);
    wait(state, DRY.orchard.appleSeconds + 1);
    expect(state.orchard.appleSeconds).toBe(0);
    press(state);
    expect(state.dialog?.pages).toEqual([APPLE_PICKED[1]]);
  });

  it('wait until your hands are free', () => {
    const state = below('tree_apple', 'autumn');
    state.bakery.bunSeconds = 10;
    press(state);
    expect(state.dialog?.pages).toEqual([APPLE_HANDS_FULL]);
    expect(state.orchard.appleSeconds).toBe(0);
  });

  it.each(['spring', 'summer', 'winter'] as const)('have nothing to pick in %s', (season) => {
    const state = below('tree_apple', season);
    press(state);
    expect(state.dialog?.pages).toEqual([APPLE_TREE_LOOK[season]]);
    expect(state.orchard.appleSeconds).toBe(0);
  });
});

describe('the beehives', () => {
  const says = (state: GameState): readonly string[] | undefined => {
    press(state);
    return state.dialog?.pages;
  };
  it('hum by day, sleep at night, and keep in from the rain', () => {
    expect(says(below('beehive', 'summer'))).toEqual([HIVE_LOOK.summer]);
    expect(says(below('beehive', 'summer', 0.02))).toEqual([HIVE_ASLEEP]);
    expect(says(below('beehive', 'winter', 0.02))).toEqual([HIVE_LOOK.winter]);
    const wet = below('beehive', 'spring');
    wet.rainSense.raining = true;
    const hive = wet.world.objects.find((o) => o.kind === 'beehive');
    if (!hive) throw new Error('no hive');
    expect(orchardPages(wet, hive, wet.timeOfDay, 'spring')).toEqual([HIVE_RAIN]);
  });
});

describe('the words', () => {
  it('villagers notice the apple only while it is in your hand, Old Tom in his own words', () => {
    const deeds = createDeeds();
    pickedApple(deeds, 2.4);
    const context = {
      villagerId: 0,
      role: 'keeper',
      now: 2.4,
      timeOfDay: 0.4,
      bunInHand: false,
      appleInHand: true,
      momentGoingOn: false,
      fishSaid: false,
    } as const;
    expect(noticedDeed(deeds, { ...context, appleInHand: false }, DRY.noticing)).toBeNull();
    const deed = noticedDeed(deeds, context, DRY.noticing);
    if (!deed) throw new Error('not noticed');
    expect(deedLine(deed, 'keeper')).toBe(APPLE_LINES[0]);
    expect(deedLine(deed, 'rancher')).toBe(APPLE_RANCHER);
  });

  it('fit one page each', () => {
    const all = [
      ...APPLE_PICKED,
      ...Object.values(APPLE_TREE_LOOK),
      ...Object.values(HIVE_LOOK),
      APPLE_ENOUGH,
      APPLE_HANDS_FULL,
      HIVE_ASLEEP,
      HIVE_RAIN,
      ...APPLE_LINES,
      APPLE_RANCHER,
    ];
    expect(new Set(all).size).toBe(all.length);
    for (const line of all) expect(line.length, line).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
  });
});
