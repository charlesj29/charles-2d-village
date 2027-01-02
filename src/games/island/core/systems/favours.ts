// Small favours for the villagers, and the friendships that come of them: which ones come up today, how
// far along you are with the one you've taken on, and how well everybody knows you. Pure: who is asked
// where, and what happens when you get there, is game/favourRound.ts.
import type { TilePoint } from '@/shared/engine/grid';
import { createRng, deriveSeed } from '@/shared/engine/random';
import {
  FAVOUR_IDS,
  FAVOURS,
  type Favour,
  type FavourId,
  type NeighbourlyRole,
} from '../content/favours';

/** The favour you've said yes to. */
export interface ActiveFavour {
  readonly id: FavourId;
  /** Still to be fetched, or in your hands. */
  step: 'fetch' | 'bring';
  /** The day you took it on. */
  readonly since: number;
}

/** You're being walked to where the favour leads next (game/favourWalk.ts). */
export interface FavourWalk {
  /** What for (it is planned afresh when that changes). */
  goal: string;
  /** How often the way there has come to nothing, and how long until the next try (seconds). */
  tries: number;
  pause: number;
  /** Standing as near as you can get to them (over a fence, say), for how long (seconds). */
  waited: number;
}

export interface Favours {
  /** How often you've done each, kept between visits: the friendships are counted from it. */
  readonly done: Map<FavourId, number>;
  /** Who could use a hand today (`plannedFor`; null: not worked out yet). */
  today: readonly FavourId[];
  plannedFor: number | null;
  active: ActiveFavour | null;
  /** Your friend by now, but they haven't had the chance to say so. */
  readonly unsaid: Set<NeighbourlyRole>;
  /** This visit's new friends, in order: each gets a note on screen. */
  readonly made: NeighbourlyRole[];
  /** Whose door you've just knocked at (it stands open while they talk to you). */
  doorHeld: TilePoint | null;
  /** You're being walked to whoever it is for (a tap on the note). */
  walk: FavourWalk | null;
}

export const createFavours = (): Favours => ({
  done: new Map(),
  today: [],
  plannedFor: null,
  active: null,
  unsaid: new Set(),
  made: [],
  doorHeld: null,
  walk: null,
});

/** What doing it is worth to somebody: a hand for both, or all for the one who wanted it fetched. */
const worthTo = (favour: Favour, role: NeighbourlyRole): number =>
  (favour.from === role ? 1 : 0) + (favour.to === role ? 1 : 0);

/** How many kindnesses somebody has had of you. */
export function kindnesses(done: ReadonlyMap<FavourId, number>, role: NeighbourlyRole): number {
  let count = 0;
  for (const [id, times] of done) count += times * worthTo(FAVOURS[id], role);
  return count;
}

/**
 * The favours of a day: a few, each asked by somebody else. New ones come before those you've done, and
 * those of people who have begun to know you before strangers' (so friendships get somewhere).
 */
export function favoursOfTheDay(
  done: ReadonlyMap<FavourId, number>,
  possible: (id: FavourId) => boolean,
  seed: number,
  day: number,
  settings: { readonly perDay: number; readonly friendAfter: number },
): FavourId[] {
  const rng = createRng(deriveSeed(seed, `favours ${String(day)}`));
  const nearlyFriends = ({ from, to }: Favour): number =>
    [from, to].some((role) => {
      const count = kindnesses(done, role);
      return count > 0 && count < settings.friendAfter;
    })
      ? 0
      : 1;
  const ranked = FAVOUR_IDS.map((id) => ({
    id,
    times: done.get(id) ?? 0,
    stranger: nearlyFriends(FAVOURS[id]),
    luck: rng.next(),
  }))
    .filter(({ id }) => possible(id))
    .sort((a, b) => a.times - b.times || a.stranger - b.stranger || a.luck - b.luck);
  const chosen: FavourId[] = [];
  for (const { id } of ranked) {
    if (chosen.length >= settings.perDay) break;
    if (!chosen.some((other) => FAVOURS[other].from === FAVOURS[id].from)) chosen.push(id);
  }
  return chosen;
}

/** You say yes: it is in your hands, or to be fetched. */
export function takeOn(favours: Favours, id: FavourId, day: number): void {
  favours.active = { id, step: FAVOURS[id].fetch ? 'fetch' : 'bring', since: day };
  favours.today = favours.today.filter((other) => other !== id);
}

/** Would doing it make the two of you friends? */
export const makesFriends = (
  done: ReadonlyMap<FavourId, number>,
  id: FavourId,
  role: NeighbourlyRole,
  friendAfter: number,
): boolean => {
  const before = kindnesses(done, role);
  return before < friendAfter && before + worthTo(FAVOURS[id], role) >= friendAfter;
};

/** You two are friends now, and they've said so. */
export function befriend(favours: Favours, role: NeighbourlyRole): void {
  favours.unsaid.delete(role);
  favours.made.push(role);
}

/**
 * Done: it is in their hands. Whoever it was for says so on the spot if that makes you friends; whoever
 * sent you says it when you next meet.
 */
export function finish(favours: Favours, friendAfter: number): void {
  const { active, done } = favours;
  if (!active) return;
  const { from, to } = FAVOURS[active.id];
  const madeFriends = makesFriends(done, active.id, to, friendAfter);
  if (from !== to && makesFriends(done, active.id, from, friendAfter)) favours.unsaid.add(from);
  done.set(active.id, (done.get(active.id) ?? 0) + 1);
  favours.active = null;
  if (madeFriends) befriend(favours, to);
}
