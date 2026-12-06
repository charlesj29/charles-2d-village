import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/engine/random';
import { FISH, FISH_IDS, type FishId } from '../content/fish';
import { ISLAND_CONFIG } from '../config';
import {
  bestCatch,
  bitingNow,
  castLine,
  chooseCatch,
  fishableWater,
  isNightForFish,
  stepFishing,
} from './fishing';
import { SEASONS } from './seasons';
import { makeTestWorld } from './testWorld';

const SETTINGS = ISLAND_CONFIG.fishing;
const STEP = 1 / 60;

describe('where a line can go in', () => {
  const pond = makeTestWorld([',,#.', 'Lll.']);

  it('from the dock into open water, or into the shallows unless they are frozen', () => {
    expect(fishableWater(pond, { x: 2, y: 0 }, { x: 2, y: 1 }, false)).toBe(true);
    expect(fishableWater(pond, { x: 2, y: 0 }, { x: 2, y: 1 }, true)).toBe(false);
    const open = makeTestWorld([',#', 'LL']);
    expect(fishableWater(open, { x: 1, y: 0 }, { x: 1, y: 1 }, true)).toBe(true);
  });

  it('not from the shore, not into dry land, not off the map', () => {
    expect(fishableWater(pond, { x: 3, y: 0 }, { x: 2, y: 1 }, false)).toBe(false);
    expect(fishableWater(pond, { x: 2, y: 0 }, { x: 3, y: 0 }, false)).toBe(false);
    expect(fishableWater(pond, { x: 2, y: 0 }, { x: 2, y: -1 }, false)).toBe(false);
  });
});

describe('the line', () => {
  it('waits, then a fish bites; struck too late, it lets go and the wait starts again', () => {
    const rng = createRng(7);
    const line = castLine(rng, SETTINGS);
    expect(line.phase).toBe('waiting');
    expect(line.seconds).toBeGreaterThanOrEqual(SETTINGS.biteAfterSeconds[0]);
    expect(line.seconds).toBeLessThanOrEqual(SETTINGS.biteAfterSeconds[1]);
    const events: string[] = [];
    for (let i = 0; i < 30 / STEP; i++) {
      const event = stepFishing(line, rng, STEP, SETTINGS);
      if (event) events.push(event);
    }
    expect(events.slice(0, 2)).toEqual(['bite', 'missed']);
    expect(line.age).toBeCloseTo(30, 5);
  });

  it('a bite lasts the bite window', () => {
    const rng = createRng(3);
    const line = castLine(rng, SETTINGS);
    let steps = 0;
    while (stepFishing(line, rng, STEP, SETTINGS) !== 'bite') steps++;
    let biteSteps = 0;
    while (stepFishing(line, rng, STEP, SETTINGS) !== 'missed') biteSteps++;
    expect(steps).toBeGreaterThan(0);
    expect((biteSteps + 1) * STEP).toBeCloseTo(SETTINGS.biteWindowSeconds, 1);
  });
});

describe('what bites', () => {
  it('something bites in every season, by day and by night', () => {
    for (const season of SEASONS) {
      for (const night of [false, true]) expect(bitingNow(season, night).length).toBeGreaterThan(2);
    }
  });

  it('eels and catfish only at night, perch and carp only by day; carp not in winter', () => {
    for (const season of SEASONS) {
      expect(bitingNow(season, false)).not.toContain('eel');
      expect(bitingNow(season, false)).not.toContain('catfish');
      expect(bitingNow(season, true)).not.toContain('perch');
    }
    expect(bitingNow('winter', false)).not.toContain('carp');
    expect(bitingNow('summer', true)).toContain('catfish');
    expect(bitingNow('winter', true)).not.toContain('catfish');
  });

  it('picks only what bites now, the common ones often and the golden carp rarely', () => {
    const rng = createRng(11);
    const counts = new Map<FishId, number>();
    const tries = 20000;
    for (let i = 0; i < tries; i++) {
      const id = chooseCatch(rng, 'summer', false);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const biting = bitingNow('summer', false);
    for (const id of counts.keys()) expect(biting).toContain(id);
    expect(counts.get('perch') ?? 0).toBeGreaterThan(counts.get('goldenCarp') ?? 0);
    const golden = (counts.get('goldenCarp') ?? 0) / tries;
    expect(golden).toBeGreaterThan(0);
    expect(golden).toBeLessThan(0.05);
  });

  it('the same rng gives the same catches', () => {
    const a = createRng(5);
    const b = createRng(5);
    for (let i = 0; i < 50; i++) {
      expect(chooseCatch(a, 'autumn', true)).toBe(chooseCatch(b, 'autumn', true));
    }
  });

  it('evening and night count as night', () => {
    expect(isNightForFish('evening')).toBe(true);
    expect(isNightForFish('night')).toBe(true);
    expect(isNightForFish('dawn')).toBe(false);
    expect(isNightForFish('afternoon')).toBe(false);
  });

  it('the best catch is the one the angler thinks most of', () => {
    expect(bestCatch(new Map())).toBeNull();
    expect(bestCatch(new Map<FishId, number>([['boot', 3]]))).toBe('boot');
    expect(
      bestCatch(
        new Map<FishId, number>([
          ['roach', 4],
          ['pike', 1],
          ['perch', 2],
        ]),
      ),
    ).toBe('pike');
    // (The golden carp beats everything.)
    const prizes = FISH_IDS.map((id) => FISH[id].prize);
    expect(FISH.goldenCarp.prize).toBe(Math.max(...prizes));
  });
});

describe('in the rain', () => {
  it('they bite sooner', () => {
    const dry = castLine(createRng(9), SETTINGS);
    const wet = castLine(createRng(9), SETTINGS, true);
    expect(wet.seconds).toBeCloseTo(dry.seconds * SETTINGS.rainWaitFactor, 6);
  });
});
