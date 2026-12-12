import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { FIRST_DAY_GOSSIP, FOX_SNIFFED, GOSSIP } from '../content/gossip';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { gossipFor, villageNews, type GossipFacts } from './gossip';
import { noticesNow, type NoticeFacts, type Notices } from './noticeBoard';

const MIDDAY = 0.45;
/** While the boat is moored at the dock. */
const BOAT_IN = (ISLAND_CONFIG.boat.mooredAt + ISLAND_CONFIG.boat.leaveAt) / 2;

function notices(overrides: Partial<NoticeFacts> = {}): Notices {
  return noticesNow(
    {
      day: 0,
      time: MIDDAY,
      seasonStart: 'summer',
      raining: false,
      hasBoat: true,
      hasStall: true,
      hasLighthouse: true,
      hasLookout: true,
      ...overrides,
    },
    ISLAND_CONFIG,
  );
}

const facts = (n: Notices, overrides: Partial<GossipFacts> = {}): GossipFacts => ({
  notices: n,
  phase: 'afternoon',
  goldenCarp: false,
  ...overrides,
});

describe('the fox in the gossip', () => {
  const plain = notices({ day: 1 });
  const fox = { morning: 1, sniffedAt: null };
  it('comes up the day after it was about, with what it sniffed at and its prints', () => {
    expect(villageNews(facts(plain))).not.toContain(GOSSIP.foxAbout);
    expect(villageNews(facts(plain, { fox }))).toContain(GOSSIP.foxAbout);
    const atTheWell = villageNews(facts(plain, { fox: { ...fox, sniffedAt: 'well' } }));
    expect(atTheWell).toContain(FOX_SNIFFED.well);
    expect(atTheWell).not.toContain(GOSSIP.foxAbout);
    expect(atTheWell).not.toContain(GOSSIP.foxPrints);
    expect(villageNews(facts(plain, { fox, pawPrints: true }))).toContain(GOSSIP.foxPrints);
    expect(villageNews(facts(plain, { fox, phase: 'evening' }))).not.toContain(GOSSIP.foxAbout);
  });
});

/** The first day (from the arrival) whose evening is `evening`. */
function dayWith(test: (n: Notices) => boolean): number {
  for (let day = 0; day < 40; day++) if (test(notices({ day }))) return day;
  throw new Error('no such day');
}

describe('village gossip', () => {
  it('points you to the cocoa while the pot is hot', () => {
    const plain = notices({ day: 1 });
    expect(villageNews(facts(plain))).not.toContain(GOSSIP.cocoa);
    expect(villageNews(facts(plain, { cocoa: true }))).toContain(GOSSIP.cocoa);
  });

  it("talks about tonight's gathering by day, not once the evening has come", () => {
    const festival = notices({ day: dayWith((n) => n.tonight === 'festival') });
    expect(villageNews(facts(festival))).toContain(GOSSIP.festivalTonight);
    expect(villageNews(facts(festival, { phase: 'evening' }))).not.toContain(
      GOSSIP.festivalTonight,
    );
    const campfire = notices({ day: dayWith((n) => n.tonight === 'campfire') });
    expect(villageNews(facts(campfire))).toContain(GOSSIP.campfireTonight);
  });

  it('hopes the rain clears before a gathering', () => {
    const day = dayWith((n) => n.tonight !== 'well');
    expect(villageNews(facts(notices({ day, raining: true })))).toContain(GOSSIP.rainBeforeTonight);
  });

  it('passes on the boat, a meteor shower, tomorrow’s festival and a new season', () => {
    const all = Array.from({ length: 24 }, (_, day) =>
      [0.2, MIDDAY, BOAT_IN].flatMap((time) => villageNews(facts(notices({ day, time })))),
    ).flat();
    for (const line of [
      GOSSIP.boatComing,
      GOSSIP.boatIn,
      GOSSIP.meteorsTonight,
      GOSSIP.festivalTomorrow,
      FIRST_DAY_GOSSIP.summer,
      FIRST_DAY_GOSSIP.autumn,
    ]) {
      expect(all, line).toContain(line);
    }
  });

  it('hears about your golden carp', () => {
    const quiet = notices({ day: dayWith((n) => n.tonight === 'well'), hasBoat: false });
    expect(villageNews(facts(quiet, { goldenCarp: true }))).toContain(GOSSIP.goldenCarp);
  });

  it('each villager picks their own piece, and another the next time', () => {
    const busy = facts(notices({ day: dayWith((n) => villageNews(facts(n)).length >= 2) }));
    expect(gossipFor(busy, 0, 0)).not.toBe(gossipFor(busy, 1, 0));
    expect(gossipFor(busy, 0, 0)).not.toBe(gossipFor(busy, 0, 1));
  });

  it('says nothing when there is no news, and every line fits one page', () => {
    const lines = [...Object.values(GOSSIP), ...Object.values(FIRST_DAY_GOSSIP)];
    for (const line of lines) expect(line.length, line).toBeLessThan(NOTICE_PAGE_MAX);
    const none = Array.from({ length: 24 }, (_, day) => notices({ day, hasBoat: false })).find(
      (n) => villageNews(facts(n, { phase: 'night' })).length === 0,
    );
    expect(none).toBeDefined();
    if (none) expect(gossipFor(facts(none, { phase: 'night' }), 3, 5)).toBeNull();
  });

  it('passes on the northern lights on a winter day, not after dark', () => {
    let day = -1;
    for (let d = 0; d < 12 && day < 0; d++) {
      if (notices({ day: d, seasonStart: 'winter' }).aurora) day = d;
    }
    expect(day).toBeGreaterThanOrEqual(0);
    const n = notices({ day, seasonStart: 'winter' });
    expect(villageNews(facts(n))).toContain(GOSSIP.auroraTonight);
    expect(villageNews(facts(n, { phase: 'night' }))).not.toContain(GOSSIP.auroraTonight);
    expect(GOSSIP.auroraTonight.length).toBeLessThan(NOTICE_PAGE_MAX);
  });
});

describe('gossip about the visitor', () => {
  it('passes on that a traveller came off the boat, while they are about', () => {
    expect(villageNews(facts(notices({ day: 1 }), { visitor: true }))).toContain(GOSSIP.visitor);
    expect(villageNews(facts(notices({ day: 1 })))).not.toContain(GOSSIP.visitor);
    expect(GOSSIP.visitor.length).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
  });
});
