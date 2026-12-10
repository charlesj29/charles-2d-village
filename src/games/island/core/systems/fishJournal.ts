// The fish journal: every kind that bites at the dock, in the order the content lists them, with
// how many you've caught this visit. Caught ones show their name and line; the rest a "???" and
// when to try (except the rare ones, which keep their secret). Pure: words from content/fish.ts.
import { biteLabel, FISH, FISH_IDS, JOURNAL, journalTally, type FishId } from '../content/fish';

export interface JournalEntry {
  readonly id: FishId;
  readonly caught: number;
  readonly title: string;
  /** Its line once caught; else null. */
  readonly line: string | null;
  readonly when: string;
}

export interface Journal {
  readonly entries: readonly JournalEntry[];
  readonly tally: string;
  /** Nothing caught yet: a word on how to start. */
  readonly empty: string | null;
}

/** Rarer than this (its weight) and the journal won't say when it bites. */
const SECRET_BELOW_WEIGHT = 1.5;

export function fishJournal(caught: ReadonlyMap<FishId, number>): Journal {
  const entries = FISH_IDS.map((id): JournalEntry => {
    const fish = FISH[id];
    const count = caught.get(id) ?? 0;
    const known = count > 0;
    const secret = !known && fish.weight < SECRET_BELOW_WEIGHT;
    return {
      id,
      caught: count,
      title: known ? fish.title : JOURNAL.notYet,
      line: known ? fish.line : null,
      when: secret ? JOURNAL.luck : biteLabel(fish),
    };
  });
  const kinds = entries.filter((entry) => entry.caught > 0).length;
  const total = entries.reduce((sum, entry) => sum + entry.caught, 0);
  return { entries, tally: journalTally(kinds, total), empty: kinds === 0 ? JOURNAL.empty : null };
}
