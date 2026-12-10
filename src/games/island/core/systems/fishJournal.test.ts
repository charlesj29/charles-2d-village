import { describe, expect, it } from 'vitest';
import { biteLabel, FISH, FISH_IDS, JOURNAL, type FishId } from '../content/fish';
import { fishJournal } from './fishJournal';

describe('the fish journal', () => {
  it('lists every kind, none caught, with a word on how to start', () => {
    const journal = fishJournal(new Map());
    expect(journal.entries.map((entry) => entry.id)).toEqual([...FISH_IDS]);
    expect(journal.entries.every((entry) => entry.title === JOURNAL.notYet)).toBe(true);
    expect(journal.entries.every((entry) => entry.line === null)).toBe(true);
    expect(journal.empty).toBe(JOURNAL.empty);
    expect(journal.tally).toBe(`0 of ${String(FISH_IDS.length)} kinds · 0 caught`);
  });

  it('names what you caught, how many, and counts them up', () => {
    const caught = new Map<FishId, number>([
      ['perch', 3],
      ['eel', 1],
    ]);
    const journal = fishJournal(caught);
    const perch = journal.entries.find((entry) => entry.id === 'perch');
    expect(perch).toMatchObject({ caught: 3, title: 'Perch', line: FISH.perch.line });
    expect(journal.empty).toBeNull();
    expect(journal.tally).toBe(`2 of ${String(FISH_IDS.length)} kinds · 4 caught`);
  });

  it('says when each bites, but keeps the rare ones a secret until caught', () => {
    const journal = fishJournal(new Map());
    const golden = journal.entries.find((entry) => entry.id === 'goldenCarp');
    const boot = journal.entries.find((entry) => entry.id === 'boot');
    const carp = journal.entries.find((entry) => entry.id === 'carp');
    expect(golden?.when).toBe(JOURNAL.luck);
    expect(boot?.when).toBe(JOURNAL.luck);
    expect(carp?.when).toBe('Spring and Summer, by day');
    const found = fishJournal(new Map<FishId, number>([['goldenCarp', 1]]));
    expect(found.entries.find((entry) => entry.id === 'goldenCarp')?.when).toBe(
      biteLabel(FISH.goldenCarp),
    );
  });

  it('words the times plainly', () => {
    expect(biteLabel(FISH.eel)).toBe('All year, at night');
    expect(biteLabel(FISH.roach)).toBe('All year, day or night');
    expect(biteLabel(FISH.pike)).toBe('Autumn and Winter, day or night');
  });
});
