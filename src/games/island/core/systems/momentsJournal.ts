// The journal's Moments page: every moment in the order the content lists them, with how many
// times you've been there to see it. Seen ones show their name and line; the rest a "???" and a
// hint for when and where to look. Pure: words from content/moments.ts.
import {
  MOMENT_IDS,
  MOMENTS,
  MOMENTS_JOURNAL,
  momentsTally,
  type MomentId,
} from '../content/moments';

export interface MomentEntry {
  readonly id: MomentId;
  readonly seen: number;
  readonly title: string;
  /** Its line once seen; else null. */
  readonly line: string | null;
  readonly hint: string;
}

export interface MomentsPage {
  readonly entries: readonly MomentEntry[];
  readonly tally: string;
  /** Nothing seen yet: a word on how to start. */
  readonly empty: string | null;
}

export function momentsJournal(seen: ReadonlyMap<MomentId, number>): MomentsPage {
  const entries = MOMENT_IDS.map((id): MomentEntry => {
    const moment = MOMENTS[id];
    const times = seen.get(id) ?? 0;
    const known = times > 0;
    return {
      id,
      seen: times,
      title: known ? moment.title : MOMENTS_JOURNAL.notYet,
      line: known ? moment.line : null,
      hint: moment.hint,
    };
  });
  const kinds = entries.filter((entry) => entry.seen > 0).length;
  return {
    entries,
    tally: momentsTally(kinds),
    empty: kinds === 0 ? MOMENTS_JOURNAL.empty : null,
  };
}
