// What's on now, or coming up next, for the little note under the clock: the evening's gathering (or music night at the inn), the
// boat, the travelling merchant, the spring picnic, the harvest table, the skaters, a night of shooting stars, northern lights or a glowing sea. Worked out
// from the same facts and schedules as the notice board (so they never disagree). Pure: which one
// and when; the words are in content/comingUp.ts.
import type { IslandConfig } from '../config';
import { auroraNight } from './aurora';
import { campfireEvening, skatingUntil } from './campfire';
import { glowingSeaNight } from './glowingSea';
import { harvestDay, harvestHours } from './harvest';
import { merchantDay } from './merchant';
import { meteorShowerNight } from './meteorShower';
import { boatSails, eveningOf, type Evening, type NoticeFacts } from './noticeBoard';
import { seasonAmount, seasonNow, type Season } from './seasons';

export type HappeningId =
  | Evening
  | 'boat'
  | 'merchant'
  | 'picnic'
  | 'harvest'
  | 'skating'
  | 'meteors'
  | 'northernLights'
  | 'glowingSea';

export type ComingUpSettings = Pick<
  IslandConfig,
  | 'comingUp'
  | 'campfire'
  | 'festival'
  | 'newYear'
  | 'boat'
  | 'lighthouse'
  | 'villageNight'
  | 'seasons'
  | 'meteorShower'
  | 'aurora'
  | 'glowingSea'
  | 'picnic'
  | 'skating'
  | 'lakeLanterns'
  | 'visitor'
  | 'merchant'
  | 'harvest'
  | 'inn'
>;

/** What the board goes by, and what else the afternoons need. */
export interface ComingUpFacts extends NoticeFacts {
  /** The island has room for a picnic, and a lake with a rink. */
  readonly hasPicnic: boolean;
  readonly hasRink: boolean;
  /** The grass is still too wet to sit on. */
  readonly wetGrass: boolean;
}

/** Still worth a walk to the lake this long after the last lantern is set (part of a day). */
const LANTERNS_LINGER = 0.06;

export interface ComingUp {
  readonly id: HappeningId;
  /** On now; waiting for the rain to stop (it would be on); or yet to start, at `at`. */
  readonly state: 'on' | 'waiting' | 'next';
  /** When it starts (a time of day). */
  readonly at: number;
}

interface Happening {
  readonly id: HappeningId;
  /** In days since the visit's first midnight (a night's end falls on the next day). */
  readonly from: number;
  readonly to: number;
  /** Rain (or snow) puts it off. */
  readonly dry: boolean;
}

/** Everything that happens on a day (its night runs on into the next morning). */
function happeningsOn(
  day: number,
  facts: ComingUpFacts,
  settings: ComingUpSettings,
): readonly Happening[] {
  if (day < 0) return [];
  const list: Happening[] = [];
  const add = (id: HappeningId, from: number, to: number, dry = true): void => {
    list.push({ id, from: day + from, to: day + (to < from ? to + 1 : to), dry });
  };
  const amountAt = (time: number, season: Season): number =>
    seasonAmount(seasonNow(day, time, facts.seasonStart, settings.seasons), season);

  const { boat, picnic, skating, campfire, festival, newYear, lakeLanterns, comingUp } = settings;
  if (facts.hasBoat && boatSails(day, facts, settings)) {
    add('boat', boat.mooredAt, boat.leaveAt, false);
  }
  // (Rain or shine: there's an awning.)
  if (facts.hasMerchant && merchantDay(day, facts.seasonStart, settings)) {
    add('merchant', ...settings.merchant.sells, false);
  }
  if (facts.hasPicnic && amountAt(picnic.from, 'spring') >= picnic.fromSpring) {
    const until = campfireEvening(day, campfire) ? picnic.toBeforeCampfire : picnic.to;
    add('picnic', picnic.from, until);
  }
  if (facts.hasHarvest && harvestDay(day, facts.seasonStart, settings)) {
    add('harvest', ...harvestHours(day, settings));
  }
  if (facts.hasRink && amountAt(skating.from, 'winter') >= skating.fromWinter) {
    add('skating', skating.from, skatingUntil(day, settings));
  }
  const evening = eveningOf(day, settings, facts);
  const starts: Readonly<Record<Evening, number>> = {
    festival: festival.music[0],
    campfire: campfire.litTimes[0],
    well: comingUp.evening[0],
    newYear: newYear.show[0],
    lanterns: lakeLanterns.setting[0],
    inn: settings.inn.music[0],
  };
  const ends: Partial<Record<Evening, number>> = {
    newYear: newYear.show[1],
    // (They burn on after the last is set.)
    lanterns: lakeLanterns.setting[1] + LANTERNS_LINGER,
    inn: settings.inn.music[1],
  };
  add(evening, starts[evening], ends[evening] ?? comingUp.evening[1], evening !== 'inn');
  if (meteorShowerNight(day, settings.meteorShower)) add('meteors', ...settings.meteorShower.hours);
  if (auroraNight(day, facts.seasonStart, settings)) {
    add('northernLights', ...settings.aurora.hours);
  }
  // (Rain or shine: the light is in the water.)
  if (glowingSeaNight(day, facts.seasonStart, settings)) {
    add('glowingSea', ...settings.glowingSea.hours, false);
  }
  return list;
}

/**
 * What's on now (whichever is over soonest, if there are two); or what would be, but for the rain;
 * or else what starts next. Null only if nothing at all is planned.
 */
export function comingUp(facts: ComingUpFacts, settings: ComingUpSettings): ComingUp | null {
  const now = facts.day + facts.time;
  const found: Record<ComingUp['state'], Happening | null> = {
    on: null,
    waiting: null,
    next: null,
  };
  for (const ahead of [-1, 0, 1]) {
    for (const h of happeningsOn(facts.day + ahead, facts, settings)) {
      if (h.from > now) {
        if (!found.next || h.from < found.next.from) found.next = h;
        continue;
      }
      // (A picnic waits for the grass to dry too: not on, and no telling when.)
      if (now >= h.to || (h.id === 'picnic' && facts.wetGrass && !facts.raining)) continue;
      const state = h.dry && facts.raining ? 'waiting' : 'on';
      const other = found[state];
      if (!other || h.to < other.to) found[state] = h;
    }
  }
  for (const state of ['on', 'waiting', 'next'] as const) {
    const h = found[state];
    if (h) return { id: h.id, state, at: h.from - Math.floor(h.from) };
  }
  return null;
}
