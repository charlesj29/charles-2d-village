// The journal's Shore page: every find the beach gives up, in the order the content lists them,
// with how many you've picked up. Found ones show their name and line; the rest a "???" and where
// to look (except the rarest, which keep their secret). Pure: words from content/shore.ts.
import {
  SECRET_BELOW_WEIGHT,
  SHORE_FIND_IDS,
  SHORE_FINDS,
  SHORE_JOURNAL,
  shoreTally,
  type ShoreFindId,
} from '../content/shore';

export interface ShoreEntry {
  readonly id: ShoreFindId;
  readonly found: number;
  readonly title: string;
  /** Its line once found; else null. */
  readonly line: string | null;
  readonly where: string;
}

export interface ShorePage {
  readonly entries: readonly ShoreEntry[];
  readonly tally: string;
  /** Nothing found yet: a word on how to start. */
  readonly empty: string | null;
}

export function shoreJournal(found: ReadonlyMap<ShoreFindId, number>): ShorePage {
  const entries = SHORE_FIND_IDS.map((id): ShoreEntry => {
    const find = SHORE_FINDS[id];
    const count = found.get(id) ?? 0;
    const known = count > 0;
    const where = find.bySea ? SHORE_JOURNAL.bySea : SHORE_JOURNAL.onBeach;
    return {
      id,
      found: count,
      title: known ? find.title : SHORE_JOURNAL.notYet,
      line: known ? find.line : null,
      where: !known && find.weight < SECRET_BELOW_WEIGHT ? SHORE_JOURNAL.luck : where,
    };
  });
  const kinds = entries.filter((entry) => entry.found > 0).length;
  const total = entries.reduce((sum, entry) => sum + entry.found, 0);
  return {
    entries,
    tally: shoreTally(kinds, total),
    empty: kinds === 0 ? SHORE_JOURNAL.empty : null,
  };
}
