import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { comingUpWhen, HAPPENINGS } from '../content/comingUp';
import { comingUp, type ComingUp, type ComingUpFacts } from './comingUp';
import { noticesNow } from './noticeBoard';
import { SEASONS, type Season } from './seasons';

const c = ISLAND_CONFIG;
const facts = (day: number, time: number, more: Partial<ComingUpFacts> = {}): ComingUpFacts => ({
  day,
  time,
  seasonStart: 'summer',
  raining: false,
  hasBoat: true,
  hasStall: true,
  hasLighthouse: true,
  hasLookout: true,
  hasPicnic: true,
  hasRink: true,
  wetGrass: false,
  ...more,
});
const at = (day: number, time: number, more?: Partial<ComingUpFacts>): ComingUp => {
  const up = comingUp(facts(day, time, more), c);
  if (!up) throw new Error('nothing coming up');
  return up;
};
const inSeason = (seasonStart: Season): Partial<ComingUpFacts> => ({ seasonStart });

describe("what's coming up", () => {
  it('has music night at the inn on a quiet evening, rain or shine, on past midnight', () => {
    const inn = { hasInn: true, ...inSeason('autumn') };
    expect(at(2, 0.72, inn)).toMatchObject({ id: 'inn', state: 'next' });
    expect(at(2, 0.8, { ...inn, raining: true })).toMatchObject({ id: 'inn', state: 'on' });
    expect(at(3, 0.02, inn)).toMatchObject({ id: 'inn', state: 'on' });
  });

  it('goes through a first summer day: the boat, the campfire, then the next evening', () => {
    expect(at(0, 0.1)).toEqual({
      id: 'boat',
      state: 'next',
      at: expect.closeTo(0.29, 5) as number,
    });
    expect(at(0, c.dayNight.startTime)).toMatchObject({ id: 'boat', state: 'on' });
    expect(at(0, 0.45)).toMatchObject({ id: 'campfire', state: 'next' });
    expect(at(0, 0.7)).toMatchObject({ id: 'campfire', state: 'on' });
    // The waves glow into the small hours.
    expect(at(0, 0.95)).toMatchObject({ id: 'glowingSea', state: 'on' });
    expect(at(1, 0.05)).toMatchObject({ id: 'glowingSea', state: 'on' });
    expect(at(1, 0.6)).toMatchObject({ id: 'festival', state: 'next' });
    expect(at(1, 0.7)).toMatchObject({ id: 'festival', state: 'on' });
    // Day 2: round the well, then the meteor shower, on past midnight.
    expect(at(2, 0.75)).toMatchObject({ id: 'well', state: 'on' });
    expect(at(2, 0.89)).toMatchObject({ id: 'meteors', state: 'on' });
    expect(at(3, 0.1)).toMatchObject({ id: 'meteors', state: 'on' });
    expect(at(3, 0.25)).toMatchObject({ id: 'campfire', state: 'next' });
  });

  it('says when the merchant is in the village, on the same day as the notice board', () => {
    const there = { hasMerchant: true };
    const [opens, packs] = c.merchant.sells;
    for (const seasonStart of SEASONS) {
      for (let day = 0; day < 12; day++) {
        const more = { ...there, ...inSeason(seasonStart), raining: true };
        const up = at(day, opens + 0.01, more);
        const board = noticesNow(facts(day, opens + 0.01, more), c).merchant;
        expect(up.id === 'merchant', `${seasonStart}, day ${String(day)}`).toBe(
          board?.kind === 'today',
        );
        // (Rain or shine.)
        if (up.id === 'merchant') expect(up.state).toBe('on');
        expect(at(day, packs + 0.001, more).id).not.toBe('merchant');
      }
    }
    expect(at(2, 0.3, there).id).toBe('boat');
    expect(at(2, 0.41, there)).toMatchObject({ id: 'merchant', state: 'next' });
  });

  it('has the picnic in spring and the skaters and northern lights in winter', () => {
    expect(at(0, 0.6, inSeason('spring'))).toMatchObject({ id: 'picnic', state: 'on' });
    // The last of the picnic, with the campfire lit; then the campfire.
    expect(at(0, 0.685, inSeason('spring'))).toMatchObject({ id: 'picnic', state: 'on' });
    expect(at(0, 0.695, inSeason('spring'))).toMatchObject({ id: 'campfire', state: 'on' });
    expect(at(0, 0.4, inSeason('winter'))).toMatchObject({ id: 'skating', state: 'next' });
    expect(at(0, 0.6, inSeason('winter'))).toMatchObject({ id: 'skating', state: 'on' });
    expect(at(0, 0.9, inSeason('winter'))).toMatchObject({ id: 'northernLights', state: 'on' });
    expect(at(0, 0.6, inSeason('summer'))).toMatchObject({ id: 'campfire', state: 'next' });
  });

  it('leaves out what the island has no room for', () => {
    expect(at(0, 0.35, { hasBoat: false })).toMatchObject({ id: 'campfire', state: 'next' });
    expect(at(0, 0.6, { ...inSeason('spring'), hasPicnic: false }).id).toBe('campfire');
    expect(at(0, 0.6, { ...inSeason('winter'), hasRink: false }).id).toBe('campfire');
  });

  it("doesn't say something is on when the rain has put it off", () => {
    expect(at(1, 0.7, { raining: true })).toMatchObject({ id: 'festival', state: 'waiting' });
    expect(at(0, 0.6, { ...inSeason('spring'), wetGrass: true })).toMatchObject({
      id: 'campfire',
      state: 'next',
    });
    // (In the rain the picnic waits for it to stop, whatever the grass.)
    expect(at(0, 0.6, { ...inSeason('spring'), wetGrass: true, raining: true })).toMatchObject({
      id: 'picnic',
      state: 'waiting',
    });
    // The boat comes rain or shine.
    expect(at(0, 0.35, { raining: true })).toMatchObject({ id: 'boat', state: 'on' });
  });

  it('keeps New Year by the lake on its evenings', () => {
    expect(at(2, 0.7, { ...inSeason('winter'), newYear: true })).toMatchObject({
      id: 'newYear',
      state: 'next',
    });
    expect(at(2, 0.8, { ...inSeason('winter'), newYear: true })).toMatchObject({
      id: 'newYear',
      state: 'on',
    });
  });

  it('has the lanterns on the last evening of summer, where there is a shore for them', () => {
    expect(at(2, 0.7, { hasLanterns: true })).toMatchObject({ id: 'lanterns', state: 'next' });
    expect(at(2, 0.8, { hasLanterns: true })).toMatchObject({ id: 'lanterns', state: 'on' });
    expect(at(2, 0.8)).toMatchObject({ id: 'well', state: 'on' });
    expect(at(2, 0.7, { ...inSeason('autumn'), hasLanterns: true }).id).toBe('well');
  });

  it('always has something, agreeing with the notice board, in few enough words', () => {
    for (const seasonStart of SEASONS) {
      for (let quarter = 0; quarter < 12 * 96; quarter++) {
        const now = facts(Math.floor(quarter / 96), (quarter % 96) / 96, {
          seasonStart,
          hasLanterns: true,
        });
        const up = comingUp(now, c);
        expect(up).not.toBeNull();
        if (!up) continue;
        expect(`${comingUpWhen(up)} ${HAPPENINGS[up.id]}`.length).toBeLessThanOrEqual(32);
        const board = noticesNow(now, c);
        if (up.state === 'on' && ['festival', 'campfire', 'well', 'lanterns'].includes(up.id)) {
          expect(board.tonight).toBe(up.id);
        }
        if (up.id === 'boat') {
          expect(up.state === 'on' ? ['in'] : ['coming', 'later']).toContain(board.boat?.kind);
        }
        if (up.id === 'northernLights' && now.time > 0.5) expect(board.aurora).not.toBeNull();
      }
    }
  });
});
