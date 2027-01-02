import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { NOTICE_PAGE_MAX, noticePages, noticeTime } from '../content/notices';
import { campfireEvening } from './campfire';
import { festivalEvening } from './festival';
import { SEASONS } from './seasons';
import { glowingSeaNight } from './glowingSea';
import { meteorShowerNight } from './meteorShower';
import { auroraNight } from './aurora';
import { eveningOf, noticeHeadline, noticesNow, type NoticeFacts } from './noticeBoard';

const SETTINGS = ISLAND_CONFIG;
const MORNING = 0.2;
const MIDDAY = 0.45;
const NIGHT = 0.9;

function facts(overrides: Partial<NoticeFacts> = {}): NoticeFacts {
  return {
    day: 0,
    time: MIDDAY,
    seasonStart: 'summer',
    raining: false,
    hasBoat: true,
    hasStall: true,
    hasLighthouse: true,
    hasLookout: true,
    ...overrides,
  };
}

describe('what the notice board says', () => {
  it('names each evening as the schedules have it', () => {
    for (let day = 0; day < 12; day++) {
      const expected = festivalEvening(day, SETTINGS.festival)
        ? 'festival'
        : campfireEvening(day, SETTINGS.campfire)
          ? 'campfire'
          : 'well';
      expect(eveningOf(day, SETTINGS)).toBe(expected);
      const n = noticesNow(facts({ day }), SETTINGS);
      expect(n.tonight).toBe(expected);
      expect(n.tomorrow).toBe(eveningOf(day + 1, SETTINGS));
    }
  });

  it('has music night at the inn, where there is one, when nothing is on out of doors', () => {
    for (let day = 0; day < 12; day++) {
      const plain = noticesNow(facts({ day }), SETTINGS);
      const n = noticesNow(facts({ day, hasInn: true, raining: true }), SETTINGS);
      expect(n.tonight).toBe(plain.tonight === 'well' ? 'inn' : plain.tonight);
      if (n.tonight === 'inn') expect(n.rainCouldStopIt).toBe(false);
      expect(n.inn).not.toBeNull();
      expect(plain.inn).toBeNull();
    }
  });

  it('counts down to the next festival when it is not tonight or tomorrow', () => {
    for (let day = 0; day < 12; day++) {
      const n = noticesNow(facts({ day }), SETTINGS);
      if (n.tonight === 'festival' || n.tomorrow === 'festival') {
        expect(n.festivalInDays).toBeNull();
        continue;
      }
      expect(n.festivalInDays).not.toBeNull();
      expect(eveningOf(day + (n.festivalInDays ?? 0), SETTINGS)).toBe('festival');
    }
  });

  it('warns that rain may stop a gathering, but not an evening at the well', () => {
    const days = Array.from({ length: 6 }, (_, day) => day);
    for (const day of days) {
      const n = noticesNow(facts({ day, raining: true }), SETTINGS);
      expect(n.rainCouldStopIt).toBe(n.tonight !== 'well');
    }
  });

  it('follows the boat: coming this morning, in at the dock, or due later', () => {
    const { mooredAt, leaveAt } = SETTINGS.boat;
    // Day 0 of summer is a boat day.
    expect(noticesNow(facts({ time: mooredAt - 0.05 }), SETTINGS).boat).toEqual({
      kind: 'coming',
      at: mooredAt,
    });
    expect(noticesNow(facts({ time: (mooredAt + leaveAt) / 2 }), SETTINGS).boat).toEqual({
      kind: 'in',
    });
    expect(noticesNow(facts({ time: leaveAt + 0.05 }), SETTINGS).boat).toEqual({
      kind: 'later',
      inDays: SETTINGS.boat.everyDays,
    });
    expect(noticesNow(facts({ hasBoat: false }), SETTINGS).boat).toBeNull();
  });

  it('keeps the boat away while it snows', () => {
    // Winter's first day would be a boat day: the next one is after winter.
    const n = noticesNow(facts({ seasonStart: 'winter', time: MORNING }), SETTINGS);
    expect(n.winter).toBe(true);
    expect(n.boat?.kind).toBe('later');
    const inDays = n.boat?.kind === 'later' ? n.boat.inDays : 0;
    expect(inDays).toBeGreaterThanOrEqual(SETTINGS.seasons.lengthDays);
  });

  it('lists what bites now and later, never the old boot', () => {
    const day = noticesNow(facts({ time: MIDDAY }), SETTINGS);
    const night = noticesNow(facts({ time: NIGHT }), SETTINGS);
    expect(day.night).toBe(false);
    expect(night.night).toBe(true);
    expect(day.bitingNow).toContain('perch');
    expect(day.bitingLater).toContain('eel');
    expect(night.bitingNow).toContain('eel');
    for (const n of [day, night]) {
      expect(n.bitingNow).not.toContain('boot');
      expect(n.bitingLater).not.toContain('boot');
      for (const id of n.bitingLater) expect(n.bitingNow).not.toContain(id);
    }
  });

  it('opens the lighthouse at dusk', () => {
    const { openTimes } = SETTINGS.lighthouse;
    expect(noticesNow(facts({ time: MIDDAY }), SETTINGS).lighthouse).toEqual({
      open: false,
      opensAt: openTimes[0],
    });
    expect(noticesNow(facts({ time: NIGHT }), SETTINGS).lighthouse?.open).toBe(true);
    expect(noticesNow(facts({ hasLighthouse: false }), SETTINGS).lighthouse).toBeNull();
  });

  it('counts the days of the season', () => {
    const length = SETTINGS.seasons.lengthDays;
    const first = noticesNow(facts({ day: 0 }), SETTINGS);
    expect(first.season).toBe('summer');
    expect(first.seasonDay).toBe(1);
    const last = noticesNow(facts({ day: length - 1 }), SETTINGS);
    expect(last.seasonDay).toBe(length);
    expect(last.nextSeason).toBe('autumn');
    expect(noticesNow(facts({ day: length }), SETTINGS).season).toBe('autumn');
  });
});

describe('the notice board pages', () => {
  it('stay short on every day, at every time, in every season', () => {
    for (const seasonStart of SEASONS) {
      for (let day = 0; day < 12; day++) {
        for (let time = 0; time < 1; time += 0.05) {
          for (const raining of [false, true]) {
            const pages = noticePages(
              noticesNow(facts({ seasonStart, day, time, raining }), SETTINGS),
            );
            expect(pages.length).toBeGreaterThanOrEqual(5);
            for (const page of pages) expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
          }
        }
      }
    }
  });

  it('read like a notice board', () => {
    const pages = noticePages(noticesNow(facts({ day: 1, time: MIDDAY }), SETTINGS));
    expect(pages[0]).toBe(
      'Village notices. Tonight: the festival! Music and dancing in the plaza after sunset.',
    );
    expect(pages).toContain('The market stall is open from 7:00 AM till 7:15 PM.');
    expect(pages).toContain('The lighthouse opens at 5:00 PM, when the lamp is lit.');
    expect(pages.some((page) => page.startsWith('Biting at the dock today: perch, roach'))).toBe(
      true,
    );
  });

  it('leave out what the island has not got', () => {
    const pages = noticePages(
      noticesNow(facts({ hasBoat: false, hasStall: false, hasLighthouse: false }), SETTINGS),
    );
    expect(pages.join(' ')).not.toMatch(/boat|market|lighthouse/i);
  });

  it('give times to the quarter hour', () => {
    expect(noticeTime(0.26)).toBe('6:15 AM');
    expect(noticeTime(0.5)).toBe('12:00 PM');
    expect(noticeTime(0.71)).toBe('5:00 PM');
  });

  it('pins up a poster of the day: festival, then campfire, then the boat, then winter', () => {
    const seen = new Set<string>();
    for (let day = 0; day < 40; day++) {
      for (const time of [MORNING, MIDDAY, NIGHT]) {
        for (const seasonStart of ['summer', 'winter'] as const) {
          const n = noticesNow(facts({ day, time, seasonStart }), SETTINGS);
          const poster = noticeHeadline(n);
          seen.add(poster);
          const boatDue = n.boat?.kind === 'coming' || n.boat?.kind === 'in';
          const expected =
            n.tonight !== 'well' ? n.tonight : boatDue ? 'boat' : n.winter ? 'winter' : 'plain';
          expect(poster).toBe(expected);
        }
      }
    }
    expect([...seen].sort()).toEqual(['boat', 'campfire', 'festival', 'plain', 'winter']);
  });

  it('no boat poster on an island without the boat', () => {
    for (let day = 0; day < 12; day++) {
      const n = noticesNow(facts({ day, time: MORNING, hasBoat: false }), SETTINGS);
      expect(noticeHeadline(n)).not.toBe('boat');
    }
  });

  it('tells of a meteor shower on its night, and where to watch it from', () => {
    for (let day = 0; day < 12; day++) {
      const pages = noticePages(noticesNow(facts({ day }), SETTINGS));
      const page = pages.find((p) => p.startsWith('Shooting stars tonight'));
      expect(page !== undefined, String(day)).toBe(meteorShowerNight(day, SETTINGS.meteorShower));
      if (page) {
        expect(page).toContain('lookout');
        expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
      }
    }
    const day = SETTINGS.meteorShower.offsetDays;
    const rainy = noticePages(
      noticesNow(facts({ day, raining: true, hasLookout: false }), SETTINGS),
    );
    const page = rainy.find((p) => p.startsWith('Shooting stars tonight')) ?? '';
    expect(page).toContain('if the sky clears');
    expect(page).toContain('lighthouse');
    expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
  });

  it('tells when the sea glows, and only then', () => {
    for (let day = 0; day < 12; day++) {
      const pages = noticePages(noticesNow(facts({ day, seasonStart: 'spring' }), SETTINGS));
      const page = pages.find((p) => p.startsWith('The sea glows tonight'));
      expect(page !== undefined, String(day)).toBe(glowingSeaNight(day, 'spring', SETTINGS));
      if (page) expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
    }
  });

  it('tells of the northern lights on their winter nights, and never in summer', () => {
    let told = 0;
    for (let day = 0; day < 12; day++) {
      const pages = noticePages(noticesNow(facts({ day, seasonStart: 'winter' }), SETTINGS));
      const page = pages.find((p) => p.startsWith('Northern lights tonight'));
      expect(page !== undefined, String(day)).toBe(auroraNight(day, 'winter', SETTINGS));
      if (page) {
        told++;
        expect(page).toContain('lookout');
        expect(page.length).toBeLessThan(NOTICE_PAGE_MAX);
      }
      const summer = noticePages(noticesNow(facts({ day, seasonStart: 'summer' }), SETTINGS));
      if (!auroraNight(day, 'summer', SETTINGS)) {
        expect(summer.some((p) => p.startsWith('Northern lights'))).toBe(false);
      }
    }
    expect(told).toBeGreaterThan(0);
  });
});
