// The journal's Friends page: everybody who lives on this island, how often you've lent each a hand,
// and whether you are friends by now. Pure: words from content/neighbourly.ts.
import { FAVOURS, type FavourId, type NeighbourlyRole } from '../content/favours';
import { FRIEND_WORDS, FRIENDS_JOURNAL, friendsTally } from '../content/neighbourly';
import { SPEAKER_NAMES } from '../content/speakers';
import { kindnesses } from './favours';

export interface FriendEntry {
  readonly id: NeighbourlyRole;
  /** How many favours they had a part in. */
  readonly favours: number;
  readonly isFriend: boolean;
  readonly title: string;
  /** What they say of you; null before you've helped them. */
  readonly line: string | null;
  readonly where: string;
}

export interface FriendsPage {
  readonly entries: readonly FriendEntry[];
  readonly tally: string;
  readonly empty: string | null;
}

/** `people`: everybody who lives here, in the page's order. */
export function friendsJournal(
  done: ReadonlyMap<FavourId, number>,
  people: readonly NeighbourlyRole[],
  friendAfter: number,
): FriendsPage {
  const entries = people.map((id): FriendEntry => {
    let favours = 0;
    for (const [favour, times] of done) {
      if (FAVOURS[favour].from === id || FAVOURS[favour].to === id) favours += times;
    }
    const isFriend = kindnesses(done, id) >= friendAfter;
    const { line, where } = FRIEND_WORDS[id];
    return {
      id,
      favours,
      isFriend,
      title: SPEAKER_NAMES[id],
      line: isFriend ? line : favours > 0 ? FRIENDS_JOURNAL.gettingThere : null,
      where,
    };
  });
  const friends = entries.filter((entry) => entry.isFriend).length;
  return {
    entries,
    tally: friendsTally(friends, people.length),
    empty: entries.every((entry) => entry.favours === 0) ? FRIENDS_JOURNAL.empty : null,
  };
}
