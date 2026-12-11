// Village gossip: what a villager passes on when you talk to them, from what's going on today
// (the evening's gathering, the boat and who came on it, a meteor shower, a new season) and what you've been up to
// (a golden carp gets round). Each villager picks their own piece, and another the next time.
// Pure: the facts in, a line out (null when there's no news).
import { FIRST_DAY_GOSSIP, GOSSIP } from '../content/gossip';
import type { DayPhase } from './dayNight';
import type { Notices } from './noticeBoard';

export interface GossipFacts {
  readonly notices: Notices;
  readonly phase: DayPhase;
  /** You have caught a golden carp (the angler tells you about it themselves). */
  readonly goldenCarp: boolean;
  /** A visitor off the boat is out and about (they don't gossip about themselves). */
  readonly visitor?: boolean;
}

/** Before the evening: the time to talk about what's on tonight. */
const BEFORE_EVENING: ReadonlySet<DayPhase> = new Set(['dawn', 'morning', 'afternoon']);

/** Everything worth passing on right now, the most pressing first. */
export function villageNews({ notices: n, phase, goldenCarp, visitor }: GossipFacts): string[] {
  const news: string[] = [];
  const daytime = BEFORE_EVENING.has(phase);
  if (daytime && n.tonight === 'festival') news.push(GOSSIP.festivalTonight);
  if (daytime && n.tonight === 'campfire') news.push(GOSSIP.campfireTonight);
  if (n.tonight === 'newYear' && phase !== 'night') news.push(GOSSIP.newYearTonight);
  if (daytime && n.rainCouldStopIt) news.push(GOSSIP.rainBeforeTonight);
  if (n.meteors && phase !== 'night') news.push(GOSSIP.meteorsTonight);
  if (n.aurora && phase !== 'night') news.push(GOSSIP.auroraTonight);
  if (n.boat?.kind === 'coming') news.push(GOSSIP.boatComing);
  if (n.boat?.kind === 'in') news.push(GOSSIP.boatIn);
  if (visitor) news.push(GOSSIP.visitor);
  if (n.tomorrow === 'festival') news.push(GOSSIP.festivalTomorrow);
  if (n.seasonDay === 1) news.push(FIRST_DAY_GOSSIP[n.season]);
  if (goldenCarp) news.push(GOSSIP.goldenCarp);
  return news;
}

/** The piece a villager passes on this time (each their own, another the next time), or null. */
export function gossipFor(facts: GossipFacts, look: number, timesTalked: number): string | null {
  const news = villageNews(facts);
  if (news.length === 0) return null;
  return news[(look + timesTalked) % news.length] ?? null;
}
