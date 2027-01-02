import { describe, expect, it } from 'vitest';
import {
  ALL_ASLEEP,
  FAVOUR_IDS,
  FAVOUR_ITEMS,
  favourLines,
  FAVOURS,
  gotIt,
  STILL_FETCHING,
  stillLookingFor,
  type FavourId,
  type FetchItem,
} from '../content/favours';
import { FRIEND_WORDS, NEIGHBOURLY_ROLES } from '../content/neighbourly';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { firstName } from '../content/speakers';
import {
  createFavours,
  favoursOfTheDay,
  finish,
  kindnesses,
  makesFriends,
  takeOn,
} from './favours';
import { friendsJournal } from './friendsJournal';

const SETTINGS = { perDay: 2, friendAfter: 2 };
const all = (): boolean => true;

describe("the day's favours", () => {
  it('are a few, each asked by somebody else, and the same again for the same day', () => {
    for (let day = 0; day < 60; day++) {
      const today = favoursOfTheDay(new Map(), all, 7, day, SETTINGS);
      expect(today).toHaveLength(2);
      expect(new Set(today.map((id) => FAVOURS[id].from)).size).toBe(2);
      expect(favoursOfTheDay(new Map(), all, 7, day, SETTINGS)).toEqual(today);
    }
    const days = new Set(
      Array.from({ length: 20 }, (_, day) =>
        favoursOfTheDay(new Map(), all, 7, day, SETTINGS).join(),
      ),
    );
    expect(days.size).toBeGreaterThan(10);
  });

  it('keep to what is possible, and leave out what you have done until all are done', () => {
    const possible = (id: FavourId): boolean => id === 'loafForTom' || id === 'oakForBruno';
    const done = new Map<FavourId, number>([['loafForTom', 1]]);
    expect(favoursOfTheDay(done, possible, 1, 1, { ...SETTINGS, perDay: 1 })).toEqual([
      'oakForBruno',
    ]);
    expect(favoursOfTheDay(done, () => false, 1, 1, SETTINGS)).toEqual([]);
  });

  it('bring you back to those who have begun to know you', () => {
    const done = new Map<FavourId, number>([['loafForTom', 1]]);
    for (let day = 0; day < 20; day++) {
      const [first] = favoursOfTheDay(done, all, 3, day, SETTINGS);
      const { from, to } = FAVOURS[first ?? 'loafForTom'];
      expect([from, to].some((role) => role === 'baker' || role === 'rancher')).toBe(true);
    }
  });

  it('make you everybody’s friend in the end', () => {
    const favours = createFavours();
    let day = 0;
    const friends = (): number =>
      NEIGHBOURLY_ROLES.filter((role) => kindnesses(favours.done, role) >= 2).length;
    while (friends() < NEIGHBOURLY_ROLES.length && day < 40) {
      for (const id of favoursOfTheDay(favours.done, all, 11, day, SETTINGS)) {
        takeOn(favours, id, day);
        finish(favours, SETTINGS.friendAfter);
      }
      day += 1;
    }
    expect(friends()).toBe(NEIGHBOURLY_ROLES.length);
    expect(day).toBeLessThan(20);
  });
});

describe('friendship', () => {
  it('comes with the second kindness; whoever sent you says so when you next meet', () => {
    const favours = createFavours();
    takeOn(favours, 'loafForTom', 0);
    expect(favours.active).toMatchObject({ id: 'loafForTom', step: 'bring' });
    finish(favours, 2);
    expect(favours.active).toBeNull();
    expect(favours.made).toEqual([]);
    expect(makesFriends(favours.done, 'loafForPip', 'baker', 2)).toBe(true);
    takeOn(favours, 'loafForPip', 0);
    finish(favours, 2);
    expect(favours.made).toEqual([]);
    expect([...favours.unsaid]).toEqual(['baker']);
  });

  it('comes at once with something fetched for them', () => {
    const favours = createFavours();
    takeOn(favours, 'shellForMay', 0);
    expect(favours.active?.step).toBe('fetch');
    finish(favours, 2);
    expect(favours.made).toEqual(['grandmother']);
    expect(favours.unsaid.size).toBe(0);
  });

  it('fills the journal’s page', () => {
    const people = ['baker', 'rancher', 'grandmother'] as const;
    expect(friendsJournal(new Map(), people, 2).empty).not.toBeNull();
    const page = friendsJournal(
      new Map<FavourId, number>([
        ['loafForTom', 1],
        ['shellForMay', 1],
      ]),
      people,
      2,
    );
    expect(page.empty).toBeNull();
    expect(page.tally).toBe('Friends with 1 of 3 villagers.');
    expect(page.entries.map((e) => [e.id, e.favours, e.isFriend])).toEqual([
      ['baker', 1, false],
      ['rancher', 1, false],
      ['grandmother', 1, true],
    ]);
    expect(page.entries[2]?.line).toBe(FRIEND_WORDS.grandmother.line);
  });
});

describe('the words', () => {
  it('fit one page each, and everybody takes part', () => {
    const names = NEIGHBOURLY_ROLES.map(firstName);
    const fetched: FetchItem[] = ['apple', 'bun', 'shell', 'fish'];
    const pages = [
      ...FAVOUR_IDS.flatMap((id) => [...FAVOURS[id].ask, FAVOURS[id].thanks]),
      ...NEIGHBOURLY_ROLES.flatMap((role) => [
        FRIEND_WORDS[role].made,
        ...FRIEND_WORDS[role].hellos,
      ]),
      ...names.flatMap((name) => [
        stillLookingFor(name),
        ...favourLines(name),
        ...fetched.map((item) => gotIt(item, name)),
      ]),
      STILL_FETCHING,
      ALL_ASLEEP,
    ];
    for (const page of pages) expect(page.length, page).toBeLessThan(NOTICE_PAGE_MAX);
    const involved = new Set(FAVOUR_IDS.flatMap((id) => [FAVOURS[id].from, FAVOURS[id].to]));
    expect([...involved].sort()).toEqual([...NEIGHBOURLY_ROLES].sort());
  });

  it('name whom it is for, and fetch only for whoever asked', () => {
    for (const id of FAVOUR_IDS) {
      const { from, to, ask, fetch, item } = FAVOURS[id];
      expect(FAVOUR_ITEMS).toContain(item);
      expect(from === to, id).toBe(fetch !== undefined);
      if (fetch) expect(fetch).toBe(item);
      const wanted = fetch ? /\*(an?|another) [^*]+\*/ : new RegExp(`\\*${firstName(to)}\\*`);
      expect(ask.join(' '), id).toMatch(wanted);
    }
  });
});
