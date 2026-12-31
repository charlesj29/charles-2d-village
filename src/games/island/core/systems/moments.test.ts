import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { MOMENT_IDS, MOMENTS, MOMENTS_JOURNAL, newMomentNote } from '../content/moments';
import { createMoments, momentsInSight, watchMoments, type MomentFacts } from './moments';
import { momentsJournal } from './momentsJournal';

const SETTINGS = ISLAND_CONFIG.moments;
const TILE = ISLAND_CONFIG.map.tileSizePx;
const SEE_PX = SETTINGS.seeTiles * TILE;
const HERE = { x: 500, y: 500 };
const NEAR = { x: HERE.x + SEE_PX - 1, y: HERE.y };
const FAR = { x: HERE.x + SEE_PX + 1, y: HERE.y };

const QUIET: MomentFacts = {
  gameSeconds: 0,
  player: HERE,
  skyView: false,
  storm: false,
  snowing: false,
  fireflies: false,
  lakeNear: false,
  geese: [],
  fox: [],
  picnic: [],
  kite: [],
  harvest: [],
  skaters: [],
  visitor: [],
  merchant: [],
  atInn: false,
  campfire: [],
  festival: [],
  lanterns: [],
  newYear: [],
  meteorShower: false,
  northernLights: false,
  glowingSea: false,
  seaNear: false,
};

describe('moments in sight', () => {
  it('sees nothing on a quiet day', () => {
    expect(momentsInSight(QUIET, SEE_PX)).toEqual([]);
  });

  it('sees the weather only out of doors', () => {
    const weather = { ...QUIET, storm: true, snowing: true };
    expect(momentsInSight(weather, SEE_PX)).toEqual(['storm', 'snowfall']);
    expect(momentsInSight({ ...weather, player: null }, SEE_PX)).toEqual([]);
  });

  it('sees what happens somewhere only from near enough', () => {
    const places = [
      'geese',
      'fox',
      'picnic',
      'kite',
      'skaters',
      'visitor',
      'campfire',
      'festival',
      'newYear',
    ];
    const ids = [
      'geese',
      'fox',
      'picnic',
      'kite',
      'skating',
      'visitor',
      'campfire',
      'festival',
      'newYear',
    ];
    places.forEach((place, i) => {
      expect(momentsInSight({ ...QUIET, [place]: [FAR] }, SEE_PX)).toEqual([]);
      expect(momentsInSight({ ...QUIET, [place]: [FAR, NEAR] }, SEE_PX)).toEqual([ids[i]]);
    });
  });

  it('sees the waves glow only by the sea, out of doors', () => {
    expect(momentsInSight({ ...QUIET, glowingSea: true }, SEE_PX)).toEqual([]);
    const bySea = { ...QUIET, glowingSea: true, seaNear: true };
    expect(momentsInSight(bySea, SEE_PX)).toEqual(['glowingSea']);
    expect(momentsInSight({ ...bySea, player: null }, SEE_PX)).toEqual([]);
  });

  it('sees fireflies only by the lake', () => {
    expect(momentsInSight({ ...QUIET, fireflies: true }, SEE_PX)).toEqual([]);
    expect(momentsInSight({ ...QUIET, fireflies: true, lakeNear: true }, SEE_PX)).toEqual([
      'fireflies',
    ]);
  });

  it('sees the night sky only from up the lookout or the lighthouse', () => {
    const sky = { ...QUIET, meteorShower: true, northernLights: true };
    expect(momentsInSight(sky, SEE_PX)).toEqual([]);
    expect(momentsInSight({ ...sky, skyView: true }, SEE_PX)).toEqual([
      'meteorShower',
      'northernLights',
    ]);
  });
});

describe('watching for moments', () => {
  const watch = (moments: ReturnType<typeof createMoments>, facts: MomentFacts): void =>
    watchMoments(moments, () => facts, SETTINGS.checkEverySeconds, SETTINGS, TILE);

  it('counts a moment once while it lasts, and again after a while away', () => {
    const moments = createMoments();
    const kite = { ...QUIET, kite: [NEAR] };
    watch(moments, kite);
    watch(moments, { ...kite, gameSeconds: 60 });
    expect(moments.seen.get('kite')).toBe(1);
    // Gone for a while, then back:
    watch(moments, { ...kite, gameSeconds: 60 + SETTINGS.apartSeconds + 1 });
    expect(moments.seen.get('kite')).toBe(2);
  });

  it('keeps counting the same moment while it stays in sight', () => {
    const moments = createMoments();
    for (let t = 0; t < SETTINGS.apartSeconds * 3; t += SETTINGS.checkEverySeconds) {
      watch(moments, { ...QUIET, gameSeconds: t, storm: true });
    }
    expect(moments.seen.get('storm')).toBe(1);
  });

  it('notes only the first time', () => {
    const moments = createMoments();
    watch(moments, { ...QUIET, visitor: [NEAR] });
    expect(moments).toMatchObject({ latest: 'visitor', notes: 1 });
    watch(moments, { ...QUIET, gameSeconds: 10_000, visitor: [NEAR] });
    expect(moments.notes).toBe(1);
    watch(moments, { ...QUIET, gameSeconds: 10_001, storm: true });
    expect(moments).toMatchObject({ latest: 'storm', notes: 2 });
  });

  it('looks only every so often', () => {
    const moments = createMoments();
    let asked = 0;
    const facts = (): MomentFacts => {
      asked += 1;
      return QUIET;
    };
    const steps = Math.round(SETTINGS.checkEverySeconds * 60 * 4);
    for (let i = 0; i < steps; i++) watchMoments(moments, facts, 1 / 60, SETTINGS, TILE);
    expect(asked).toBeGreaterThanOrEqual(4);
    expect(asked).toBeLessThanOrEqual(5);
  });
});

describe('the Moments page', () => {
  it('lists every moment, the unseen ones with a hint', () => {
    const page = momentsJournal(new Map());
    expect(page.entries.map((entry) => entry.id)).toEqual([...MOMENT_IDS]);
    expect(page.empty).toBe(MOMENTS_JOURNAL.empty);
    expect(page.tally).toBe(`0 of ${String(MOMENT_IDS.length)} moments`);
    for (const entry of page.entries) {
      expect(entry.title).toBe(MOMENTS_JOURNAL.notYet);
      expect(entry.line).toBeNull();
      expect(entry.hint.length).toBeGreaterThan(10);
    }
  });

  it('names the ones seen, and how many times', () => {
    const page = momentsJournal(new Map([['geese', 2]]));
    const geese = page.entries.find((entry) => entry.id === 'geese');
    expect(geese).toMatchObject({ seen: 2, title: MOMENTS.geese.title, line: MOMENTS.geese.line });
    expect(page.empty).toBeNull();
    expect(page.tally).toBe(`1 of ${String(MOMENT_IDS.length)} moments`);
    expect(newMomentNote('geese')).toBe(`New in your journal: ${MOMENTS.geese.title}`);
  });
});
