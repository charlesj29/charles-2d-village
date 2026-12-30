// What the village notice board says: worked out from the day, the time and the island's
// schedules (the campfire and festival evenings, the market stall, the boat, what bites at the
// dock, the lighthouse, the season). Pure: the game hands in the facts, content/notices.ts words it.
import type { IslandConfig } from '../config';
import type { FishId } from '../content/fish';
import { boatDay } from './boat';
import { campfireEvening } from './campfire';
import { dayPhase, duringTimes } from './dayNight';
import { festivalEvening } from './festival';
import { meteorShowerNight } from './meteorShower';
import { auroraNight } from './aurora';
import { bitingNow, isNightForFish } from './fishing';
import { lanternEvening } from './lakeLanterns';
import { merchantDay } from './merchant';
import { seasonNow, seasonShown, type Season } from './seasons';

export type NoticeSettings = Pick<
  IslandConfig,
  | 'campfire'
  | 'festival'
  | 'boat'
  | 'lighthouse'
  | 'villageNight'
  | 'seasons'
  | 'meteorShower'
  | 'aurora'
  | 'lakeLanterns'
  | 'visitor'
  | 'merchant'
>;

/** What the game knows right now. */
export interface NoticeFacts {
  /** The island day (from the arrival) and the time the village keeps (0..1). */
  readonly day: number;
  readonly time: number;
  /** The season the visit started in. */
  readonly seasonStart: Season;
  readonly raining: boolean;
  /** Which of the island's places there are (the boat needs open lake by the dock). */
  readonly hasBoat: boolean;
  readonly hasStall: boolean;
  readonly hasLighthouse: boolean;
  readonly hasLookout: boolean;
  /** The calendar says New Year and there is a lakeshore to see it in from. */
  readonly newYear?: boolean;
  /** The lake has a shore to set lanterns on the water from (on the evening for it). */
  readonly hasLanterns?: boolean;
  /** The lake is frozen over: the fishing is through the ice. */
  readonly throughIce?: boolean;
  /** There is room on the plaza for the travelling merchant's stall. */
  readonly hasMerchant?: boolean;
}

/**
 * Where the village spends an evening: the festival, the campfire, or round the well (by the lake,
 * watching the fireworks, while the calendar says New Year; with lanterns on the last of summer).
 */
export type Evening = 'festival' | 'campfire' | 'well' | 'newYear' | 'lanterns';

export type BoatNews =
  /** Due at the dock today, mooring at `at` (island time). */
  | { readonly kind: 'coming'; readonly at: number }
  | { readonly kind: 'in' }
  | { readonly kind: 'later'; readonly inDays: number }
  /** Nothing due within the week. */
  | { readonly kind: 'none' };

/** The travelling merchant: on the plaza today (open `from` till `to`; over for the day yet?), or due soon. */
export type MerchantNews =
  | { readonly kind: 'today'; readonly from: number; readonly to: number }
  | { readonly kind: 'soon'; readonly inDays: number };

export interface Notices {
  readonly season: Season;
  /** It looks like winter now (no boat while it snows). */
  readonly winter: boolean;
  /** Day of the season (1 = its first) and how many it has; then the next season. */
  readonly seasonDay: number;
  readonly seasonDays: number;
  readonly nextSeason: Season;
  readonly tonight: Evening;
  readonly tomorrow: Evening;
  /** Days until the next festival evening after tomorrow (null if one is tonight or tomorrow). */
  readonly festivalInDays: number | null;
  /** Tonight's gathering may be called off (it's raining now). */
  readonly rainCouldStopIt: boolean;
  /** The market stall's hours, if there is one. */
  readonly stall: { readonly opens: number; readonly closes: number } | null;
  readonly boat: BoatNews | null;
  /** Null when there is nothing to say (gone again, or not due for days). */
  readonly merchant: MerchantNews | null;
  /** What bites at the dock (or through the ice) now, and (not yet biting) after dark or by day. */
  readonly bitingNow: readonly FishId[];
  readonly bitingLater: readonly FishId[];
  readonly night: boolean;
  readonly throughIce: boolean;
  /** The lighthouse: open now, or the time it opens; null without one. */
  readonly lighthouse: { readonly open: boolean; readonly opensAt: number } | null;
  /**
   * A meteor shower tonight: from when, where to watch it from, and whether it hangs on the rain
   * clearing (null if not tonight).
   */
  readonly meteors: {
    readonly from: number;
    readonly bestFrom: 'lookout' | 'lighthouse' | null;
    readonly ifClear: boolean;
  } | null;
  /** The northern lights tonight (winter): from when, where to watch, whether it waits on the rain. */
  readonly aurora: {
    readonly from: number;
    readonly bestFrom: 'lookout' | 'lighthouse' | null;
    readonly ifClear: boolean;
  } | null;
}

/**
 * The poster in the board's top corner: the day's big news. The festival (or New Year) tonight, else the
 * campfire, else the boat while it is due or in, else a snowflake in winter; otherwise a plain sheet.
 */
export type NoticeHeadline = 'festival' | 'campfire' | 'boat' | 'winter' | 'plain';

const PARTIES: ReadonlySet<Evening> = new Set(['festival', 'newYear', 'lanterns']);

export function noticeHeadline(notices: Notices): NoticeHeadline {
  // (New Year and the lanterns by the lake get the festival's poster: they're parties too.)
  if (PARTIES.has(notices.tonight)) return 'festival';
  if (notices.tonight === 'campfire') return 'campfire';
  if (notices.boat?.kind === 'coming' || notices.boat?.kind === 'in') return 'boat';
  return notices.winter ? 'winter' : 'plain';
}

/** Looked this many days ahead for the next festival and the next boat. */
const LOOK_AHEAD_DAYS = 7;
/** The merchant is announced this many days before. */
const MERCHANT_SOON_DAYS = 2;
/** What turns up on a line but isn't worth a notice. */
const NOT_NEWS: ReadonlySet<FishId> = new Set(['boot']);

/** Where the village gathers on the evening of a day. */
export function eveningOf(
  day: number,
  settings: NoticeSettings,
  facts: Pick<NoticeFacts, 'newYear' | 'hasLanterns'> & { readonly seasonStart?: Season } = {},
): Evening {
  if (festivalEvening(day, settings.festival)) return 'festival';
  if (campfireEvening(day, settings.campfire)) return 'campfire';
  if (facts.newYear === true) return 'newYear';
  const { hasLanterns, seasonStart } = facts;
  return hasLanterns === true && seasonStart && lanternEvening(day, seasonStart, settings)
    ? 'lanterns'
    : 'well';
}

/** The season shown on a day (by midday), as the boat and the weather see it. */
function seasonOnDay(day: number, facts: NoticeFacts, settings: NoticeSettings): Season {
  return seasonShown(seasonNow(day, 0.5, facts.seasonStart, settings.seasons));
}

/** Whether the boat sails on a day: on its days, but not in winter. */
export function boatSails(day: number, facts: NoticeFacts, settings: NoticeSettings): boolean {
  return boatDay(day, settings.boat) && seasonOnDay(day, facts, settings) !== 'winter';
}

function boatNews(facts: NoticeFacts, settings: NoticeSettings): BoatNews | null {
  if (!facts.hasBoat) return null;
  const { mooredAt, leaveAt } = settings.boat;
  if (boatSails(facts.day, facts, settings)) {
    if (facts.time < mooredAt) return { kind: 'coming', at: mooredAt };
    if (facts.time < leaveAt) return { kind: 'in' };
  }
  for (let ahead = 1; ahead <= LOOK_AHEAD_DAYS; ahead++) {
    if (boatSails(facts.day + ahead, facts, settings)) return { kind: 'later', inDays: ahead };
  }
  return { kind: 'none' };
}

function merchantNews(facts: NoticeFacts, settings: NoticeSettings): MerchantNews | null {
  if (facts.hasMerchant !== true) return null;
  const [from, to] = settings.merchant.sells;
  const comes = (day: number): boolean => merchantDay(day, facts.seasonStart, settings);
  if (comes(facts.day) && facts.time < to) return { kind: 'today', from, to };
  for (let ahead = 1; ahead <= MERCHANT_SOON_DAYS; ahead++) {
    if (comes(facts.day + ahead)) return { kind: 'soon', inDays: ahead };
  }
  return null;
}

/** Where to watch the night sky from: the lookout, else the lighthouse. */
function watchFrom(facts: NoticeFacts): 'lookout' | 'lighthouse' | null {
  return facts.hasLookout ? 'lookout' : facts.hasLighthouse ? 'lighthouse' : null;
}

/** Everything the board has to say right now. */
export function noticesNow(facts: NoticeFacts, settings: NoticeSettings): Notices {
  const { day, time } = facts;
  const now = seasonNow(day, time, facts.seasonStart, settings.seasons);
  const length = Math.max(1, settings.seasons.lengthDays);
  const tonight = eveningOf(day, settings, facts);
  const tomorrow = eveningOf(day + 1, settings, facts);
  let festivalInDays: number | null = null;
  if (tonight !== 'festival' && tomorrow !== 'festival') {
    for (let ahead = 2; ahead <= LOOK_AHEAD_DAYS && festivalInDays === null; ahead++) {
      if (eveningOf(day + ahead, settings) === 'festival') festivalInDays = ahead;
    }
  }
  const night = isNightForFish(dayPhase(time));
  const season = seasonShown(now);
  const throughIce = facts.throughIce === true;
  const biting = bitingNow(season, night, throughIce).filter((id) => !NOT_NEWS.has(id));
  const later = bitingNow(season, !night, throughIce).filter(
    (id) => !NOT_NEWS.has(id) && !biting.includes(id),
  );
  const { openTimes } = settings.lighthouse;
  return {
    season: now.season,
    winter: season === 'winter',
    seasonDay: (Math.max(0, day) % length) + 1,
    seasonDays: length,
    nextSeason: now.next,
    tonight,
    tomorrow,
    festivalInDays,
    rainCouldStopIt: facts.raining && tonight !== 'well',
    stall: facts.hasStall
      ? { opens: settings.villageNight.stallOpens, closes: settings.villageNight.stallCloses }
      : null,
    boat: boatNews(facts, settings),
    merchant: merchantNews(facts, settings),
    bitingNow: biting,
    bitingLater: later,
    night,
    throughIce,
    lighthouse: facts.hasLighthouse
      ? { open: duringTimes(time, openTimes), opensAt: openTimes[0] }
      : null,
    meteors: meteorShowerNight(day, settings.meteorShower)
      ? { from: settings.meteorShower.hours[0], bestFrom: watchFrom(facts), ifClear: facts.raining }
      : null,
    aurora: auroraNight(day, facts.seasonStart, settings)
      ? { from: settings.aurora.hours[0], bestFrom: watchFrom(facts), ifClear: facts.raining }
      : null,
  };
}
