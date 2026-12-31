// Village gossip: what a villager passes on when you talk to them, from what's going on today
// (the evening's gathering, the boat and who came on it, a meteor shower, a new season) and what you've been up to
// (a golden carp gets round), and the fox that was about last night. Each villager picks their own piece, and another the next time.
// Pure: the facts in, a line out (null when there's no news).
import { FIRST_DAY_GOSSIP, FOX_SNIFFED, GOSSIP } from '../content/gossip';
import type { DayPhase } from './dayNight';
import type { FoxNews } from './foxTracks';
import type { Notices } from './noticeBoard';

export interface GossipFacts {
  readonly notices: Notices;
  readonly phase: DayPhase;
  /** You have caught a golden carp (the angler tells you about it themselves). */
  readonly goldenCarp: boolean;
  /** A visitor off the boat is out and about (they don't gossip about themselves). */
  readonly visitor?: boolean;
  /** The travelling merchant's stall is open on the plaza. */
  readonly merchant?: boolean;
  /** A fox was about last night (and what it sniffed at), and its paw prints are still there. */
  readonly fox?: FoxNews | null;
  readonly pawPrints?: boolean;
  /** The cocoa stand is out by the rink, its pot hot. */
  readonly cocoa?: boolean;
  /** It rains, and the inn is open. */
  readonly innInRain?: boolean;
  /** There is a picnic this afternoon (not over yet). */
  readonly picnic?: boolean;
  /** The orchard's apples are ripe for picking. */
  readonly apples?: boolean;
}

/** Before the evening: the time to talk about what's on tonight. */
const BEFORE_EVENING: ReadonlySet<DayPhase> = new Set(['dawn', 'morning', 'afternoon']);

/** Everything worth passing on right now, the most pressing first. */
export function villageNews({
  notices: n,
  phase,
  goldenCarp,
  visitor,
  merchant,
  fox,
  pawPrints,
  cocoa,
  innInRain,
  picnic,
  apples,
}: GossipFacts): string[] {
  const news: string[] = [];
  const daytime = BEFORE_EVENING.has(phase);
  if (daytime && n.tonight === 'festival') news.push(GOSSIP.festivalTonight);
  if (daytime && n.tonight === 'campfire') news.push(GOSSIP.campfireTonight);
  if (n.tonight === 'newYear' && phase !== 'night') news.push(GOSSIP.newYearTonight);
  if (n.tonight === 'lanterns' && phase !== 'night') news.push(GOSSIP.lanternsTonight);
  if (daytime && n.rainCouldStopIt) news.push(GOSSIP.rainBeforeTonight);
  if (n.meteors && phase !== 'night') news.push(GOSSIP.meteorsTonight);
  if (n.aurora && phase !== 'night') news.push(GOSSIP.auroraTonight);
  if (n.glowingSea) news.push(GOSSIP.seaGlowsTonight);
  if (merchant) news.push(GOSSIP.merchantHere);
  if (n.merchant?.kind === 'today' && n.boat?.kind === 'coming') news.push(GOSSIP.merchantComing);
  else if (n.boat?.kind === 'coming') news.push(GOSSIP.boatComing);
  if (n.boat?.kind === 'in') news.push(GOSSIP.boatIn);
  if (visitor) news.push(GOSSIP.visitor);
  if (daytime && fox) news.push(fox.sniffedAt ? FOX_SNIFFED[fox.sniffedAt] : GOSSIP.foxAbout);
  if (daytime && fox && pawPrints) news.push(GOSSIP.foxPrints);
  if (picnic) news.push(GOSSIP.picnic);
  if (daytime && n.harvest?.kind === 'today') news.push(GOSSIP.harvestToday);
  if (n.harvest?.kind === 'soon' && n.harvest.inDays === 1) news.push(GOSSIP.harvestTomorrow);
  if (n.tonight === 'inn' && !innInRain) news.push(GOSSIP.innTonight);
  if (innInRain) news.push(GOSSIP.innInRain);
  if (cocoa) news.push(GOSSIP.cocoa);
  if (daytime && apples) news.push(GOSSIP.applesRipe);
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
