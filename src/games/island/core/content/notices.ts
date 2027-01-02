// The village notice board's wording: what's on tonight and tomorrow, the season, the market
// stall's hours, the boat, what's biting at the dock and the lighthouse (the facts come from
// systems/noticeBoard.ts). One short page each, so the message box shows it whole.
import type { DayOutTo } from './daysOut';
import { FISH, type FishId } from './fish';
import type { Evening, Notices } from '../systems/noticeBoard';
import { clockLabel12 } from '../systems/dayNight';

/** Every page stays shorter than this. */
export const NOTICE_PAGE_MAX = 120;
/** Times on the board are rounded to the quarter hour (a day has this many quarters). */
const QUARTERS_A_DAY = 96;

const TONIGHT: Readonly<Record<Evening, string>> = {
  festival: 'the festival! Music and dancing in the plaza after sunset',
  campfire: 'a campfire on the beach, everyone welcome from dusk',
  well: 'the village gathers round the well after supper',
  newYear: 'New Year by the lake! Fireworks over the water after sunset',
  lanterns: 'lanterns on the lake! Come down to the shore as it gets dark',
  inn: 'music night at the Sleepy Fox, the inn with the purple roof',
};
const TOMORROW: Readonly<Record<Evening, string>> = {
  festival: 'the festival in the plaza',
  campfire: 'a campfire on the beach',
  well: 'an evening round the well',
  newYear: 'New Year by the lake',
  lanterns: 'lanterns on the lake',
  inn: 'music night at the Sleepy Fox',
};
const GOLDEN_CARP = ' And a golden carp, they say!';

const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** "6:15 AM", to the nearest quarter hour. */
export function noticeTime(time: number): string {
  const { time: clock, half } = clockLabel12(Math.round(time * QUARTERS_A_DAY) / QUARTERS_A_DAY);
  return `${clock} ${half}`;
}

/** "perch, roach and carp" (fish names without their "a"). */
function fishList(ids: readonly FishId[]): string {
  const names = ids.map((id) => FISH[id].name.replace(/^(a|an) /, ''));
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1] ?? ''}`;
}

function tonightPage(n: Notices): string {
  const rain = n.rainCouldStopIt ? ' (if the rain clears)' : '';
  return `Village notices. Tonight: ${TONIGHT[n.tonight]}${rain}.`;
}

function aheadPage(n: Notices): string {
  const festival =
    n.festivalInDays === null ? '' : ` Next festival: in ${String(n.festivalInDays)} days.`;
  const left = n.seasonDays - n.seasonDay;
  const season =
    left === 0
      ? ` Last day of ${n.season}: ${n.nextSeason} comes tomorrow.`
      : ` ${capital(n.nextSeason)} comes in ${String(left + 1)} days.`;
  return `Tomorrow night: ${TOMORROW[n.tomorrow]}.${festival}${season}`;
}

function handsPage({ needAHand }: Notices): string | null {
  if (needAHand.length === 0) return null;
  const names = needAHand.map((name) => `*${name}*`).join(' and ');
  return `Hands wanted! ${names} could use a little help today.`;
}

const OFF_TO: Readonly<Record<DayOutTo, string>> = {
  lookout: 'painting by the lookout',
  woods: 'in the woods',
  beach: 'on the beach',
  meadow: 'out with the sheep',
};

function daysOutPage({ daysOut }: Notices): string | null {
  if (daysOut.length === 0) return null;
  const out = daysOut.map(({ to, who }) => `${who.join(' and ')} ${OFF_TO[to]}`);
  return `Out today: ${out.join(', ')}.`;
}

function stallPage(n: Notices): string | null {
  if (!n.stall) return null;
  return `The market stall is open from ${noticeTime(n.stall.opens)} till ${noticeTime(n.stall.closes)}.`;
}

function innPage(n: Notices): string | null {
  if (!n.inn) return null;
  const hours = `from ${noticeTime(n.inn.opens)} till ${noticeTime(n.inn.closes)}`;
  return n.raining
    ? `Wet through? There is soup on the fire at the Sleepy Fox, ${hours}.`
    : `The Sleepy Fox: soup and a warm seat, ${hours}.`;
}

function boatPage(n: Notices): string | null {
  const boat = n.boat;
  if (!boat) return null;
  switch (boat.kind) {
    case 'coming':
      return `The boat calls at the dock this morning, about ${noticeTime(boat.at)}.`;
    case 'in':
      return 'The boat is in at the dock now!';
    case 'later': {
      const when = boat.inDays === 1 ? 'tomorrow morning' : `in ${String(boat.inDays)} days`;
      return n.winter
        ? `No boat while it snows: the next one is due ${when}.`
        : `The boat comes again ${when}.`;
    }
    case 'none':
      return 'No boat due this week.';
  }
}

function merchantPage(n: Notices): string | null {
  const { merchant } = n;
  if (!merchant) return null;
  if (merchant.kind === 'today') {
    const [from, to] = [noticeTime(merchant.from), noticeTime(merchant.to)];
    return `Today only: a travelling merchant in the village, from ${from} till ${to}!`;
  }
  const when = merchant.inDays === 1 ? 'tomorrow' : `in ${String(merchant.inDays)} days`;
  return `A travelling merchant comes with the boat ${when}. Look for the striped awning!`;
}

function harvestPage(n: Notices): string | null {
  const { harvest } = n;
  if (!harvest) return null;
  if (harvest.kind === 'today') {
    const rain = n.raining ? ' (if the rain clears)' : '';
    const [from, to] = [noticeTime(harvest.from), noticeTime(harvest.to)];
    return `The harvest table is out today, from ${from} till ${to}${rain}. Everyone bring something!`;
  }
  const when = harvest.inDays === 1 ? 'tomorrow' : `in ${String(harvest.inDays)} days`;
  return `The harvest table is ${when}: pumpkins, bread and pie, and a seat for everyone.`;
}

function fishPage(n: Notices): string | null {
  const now = n.bitingNow.filter((id) => id !== 'goldenCarp');
  const later = n.bitingLater.filter((id) => id !== 'goldenCarp');
  if (now.length === 0) return null;
  const when = n.night ? 'tonight' : 'today';
  const next = later.length > 0 ? ` ${n.night ? 'By day' : 'After dark'}: ${fishList(later)}.` : '';
  const where = n.throughIce ? 'through the ice' : 'at the dock';
  const page = `Biting ${where} ${when}: ${fishList(now)}.${next}`;
  // (The golden carp is a rumour: mentioned only when there's room for it.)
  const golden = n.bitingNow.includes('goldenCarp') ? GOLDEN_CARP : '';
  return (page + golden).length < NOTICE_PAGE_MAX ? page + golden : page;
}

function lighthousePage(n: Notices): string | null {
  if (!n.lighthouse) return null;
  return n.lighthouse.open
    ? 'The lighthouse is open tonight: climb up for the view over the sea.'
    : `The lighthouse opens at ${noticeTime(n.lighthouse.opensAt)}, when the lamp is lit.`;
}

const WATCH_FROM = {
  lookout: ' Best seen from the lookout.',
  lighthouse: ' Climb the lighthouse to watch.',
} as const;

function meteorPage(n: Notices): string | null {
  if (!n.meteors) return null;
  const clear = n.meteors.ifClear ? ' (if the sky clears)' : '';
  const where = n.meteors.bestFrom ? WATCH_FROM[n.meteors.bestFrom] : '';
  return `Shooting stars tonight${clear}! A meteor shower from ${noticeTime(n.meteors.from)}.${where}`;
}

function auroraPage(n: Notices): string | null {
  if (!n.aurora) return null;
  const clear = n.aurora.ifClear ? ' (if the sky clears)' : '';
  const where = n.aurora.bestFrom ? WATCH_FROM[n.aurora.bestFrom] : '';
  return `Northern lights tonight${clear}! Look up after ${noticeTime(n.aurora.from)}, and wrap up warm.${where}`;
}

function glowingSeaPage(n: Notices): string | null {
  if (!n.glowingSea) return null;
  return `The sea glows tonight! Blue waves all along the shore, from ${noticeTime(n.glowingSea.from)}. Best from the beach.`;
}

/** The board's pages, in the order they are read. */
export function noticePages(n: Notices): string[] {
  return [
    tonightPage(n),
    handsPage(n),
    daysOutPage(n),
    merchantPage(n),
    harvestPage(n),
    meteorPage(n),
    auroraPage(n),
    glowingSeaPage(n),
    aheadPage(n),
    stallPage(n),
    innPage(n),
    boatPage(n),
    fishPage(n),
    lighthousePage(n),
  ].filter((page) => page !== null);
}
