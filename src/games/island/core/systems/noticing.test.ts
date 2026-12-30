import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../config';
import { FISH_IDS } from '../content/fish';
import { MOMENT_IDS } from '../content/moments';
import {
  AWAY_LINES,
  BUN_BAKER,
  BUN_LINES,
  fishLines,
  momentLines,
  shoreLines,
  SLEPT_IN_LINES,
} from '../content/noticing';
import { NOTICE_PAGE_MAX } from '../content/notices';
import { SHORE_FIND_IDS } from '../content/shore';
import {
  cameBack,
  caughtFish,
  createDeeds,
  deedLine,
  foundOnShore,
  noticedDeed,
  sawMoment,
  sleptIn,
  tookBun,
  type Deeds,
  type NoticeContext,
} from './noticing';

const SETTINGS = ISLAND_CONFIG.noticing;
const context = (overrides: Partial<NoticeContext> = {}): NoticeContext => ({
  villagerId: 0,
  role: 'keeper',
  now: 2.4,
  timeOfDay: 0.4,
  bunInHand: false,
  appleInHand: false,
  momentGoingOn: false,
  fishSaid: false,
  ...overrides,
});

/** What they say, and it's said. */
function says(deeds: Deeds, overrides: Partial<NoticeContext> = {}): string | null {
  const now = context(overrides);
  const deed = noticedDeed(deeds, now, SETTINGS);
  const line = deed && deedLine(deed, now.role);
  deed?.mentionedBy.push(now.villagerId);
  return line;
}

describe('villagers notice what you do', () => {
  it('has nothing to say when you have done nothing', () => {
    expect(says(createDeeds())).toBeNull();
  });

  it('comes up once a villager, in other words each time, and only from the first few', () => {
    const deeds = createDeeds();
    caughtFish(deeds, 'pike', 2.3);
    expect(says(deeds, { villagerId: 0 })).toBe(fishLines('pike')[0]);
    expect(says(deeds, { villagerId: 0 })).toBeNull();
    expect(says(deeds, { villagerId: 1 })).toBe(fishLines('pike')[1]);
    expect(says(deeds, { villagerId: 2 })).toBeNull();
    // Another catch is news again.
    caughtFish(deeds, 'eel', 2.35);
    expect(says(deeds, { villagerId: 0 })).toBe(fishLines('eel')[0]);
  });

  it('starts with the freshest news, then the rest, and forgets it after a day', () => {
    const deeds = createDeeds();
    foundOnShore(deeds, 'cowrie', 2.1);
    caughtFish(deeds, 'perch', 2.2);
    sawMoment(deeds, 'geese', 2.15);
    expect(says(deeds)).toBe(fishLines('perch')[0]);
    expect(says(deeds)).toBe(momentLines('geese')[0]);
    expect(says(deeds)).toBe(shoreLines('cowrie')[0]);
    expect(says(deeds, { villagerId: 1, now: 2.3 + SETTINGS.newsDays })).toBeNull();
  });

  it('sees the bun only while it is in your hand (even somebody off the boat does)', () => {
    const deeds = createDeeds();
    tookBun(deeds, 2.39);
    caughtFish(deeds, 'perch', 2.395);
    expect(says(deeds, { villagerId: 7, role: 'visitor' })).toBeNull();
    expect(says(deeds, { villagerId: 7, role: 'visitor', bunInHand: true })).toBe(BUN_LINES[0]);
    expect(says(deeds, { villagerId: 2, role: 'baker', bunInHand: true })).toBe(BUN_BAKER);
    expect(says(deeds, { villagerId: 0, bunInHand: true })).toBe(BUN_LINES[2]);
  });

  it('waits until a moment is over, and leaves the fish to the angler who just mentioned it', () => {
    const deeds = createDeeds();
    sawMoment(deeds, 'festival', 2.3);
    expect(says(deeds, { momentGoingOn: true })).toBeNull();
    expect(says(deeds)).toBe(momentLines('festival')[0]);
    caughtFish(deeds, 'trout', 2.3);
    expect(says(deeds, { villagerId: 1, role: 'owl', fishSaid: true })).toBe(
      momentLines('festival')[1],
    );
  });

  it('teases you for sleeping in that morning only, and is glad to see you back', () => {
    const deeds = createDeeds();
    sleptIn(deeds, 2.34);
    expect(says(deeds)).toBe(SLEPT_IN_LINES[0]);
    expect(says(deeds, { villagerId: 1, now: 2.7, timeOfDay: 0.7 })).toBeNull();
    expect(says(deeds, { villagerId: 1, now: 3.1, timeOfDay: 0.1 })).toBeNull();
    cameBack(deeds, 2.35);
    expect(says(deeds, { villagerId: 1 })).toBe(AWAY_LINES[0]);
  });

  it('has a few short lines for everything, none the same', () => {
    const all = [
      ...FISH_IDS.map(fishLines),
      ...SHORE_FIND_IDS.map(shoreLines),
      ...MOMENT_IDS.map(momentLines),
      BUN_LINES,
      SLEPT_IN_LINES,
      AWAY_LINES,
      [BUN_BAKER],
    ];
    for (const lines of all.slice(0, -1)) expect(lines.length).toBeGreaterThan(1);
    const flat = all.flat();
    expect(new Set(flat).size).toBe(flat.length);
    for (const line of flat) expect(line.length, line).toBeLessThanOrEqual(NOTICE_PAGE_MAX);
  });
});
