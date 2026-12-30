// The travelling merchant: once a season (not in winter, when the boat stays at home) someone comes
// off the morning boat with a tall pack on their back, walks up to the village and turns it into a
// stall on the plaza, with different goods every season. The villagers come over to look. In the
// afternoon it all goes back into the pack, and the merchant leaves on the evening boat. Pure:
// which day, where the stall stands (open ground all round it, so it is in nobody's way), and who
// comes to look when.
import { floodFill, isInBounds, toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import type { Activity, Errand, Villager } from '../entities/villager';
import type { World } from '../world/world';
import { boatDay } from './boat';
import { seasonNow, seasonShown, type Season } from './seasons';
import { visitorDay } from './visitor';

/** The seasons the merchant comes in, each with its own goods. */
export type MerchantSeason = Exclude<Season, 'winter'>;

export type MerchantDaySettings = Pick<IslandConfig, 'boat' | 'visitor' | 'seasons'>;

export interface MerchantStall {
  /** The two tiles it stands on, left to right. */
  readonly tiles: readonly [TilePoint, TilePoint];
  /** Behind it, looking out over the counter. */
  readonly counter: Errand;
  /** Before it, either end: where you stand to look at what's there. */
  readonly fronts: readonly [Errand, Errand];
}

/** Where the merchant goes: ashore, up to the stall, and back down to wait for the boat. */
export interface MerchantPlan {
  readonly landing: Errand;
  /** Where to wait when a visitor waits on the landing (beside it). */
  readonly waitBeside: Errand;
  readonly stall: MerchantStall;
}

/** The season as it looks at a time of a day. */
const seasonAt = (
  day: number,
  time: number,
  start: Season,
  settings: Pick<IslandConfig, 'seasons'>,
): Season => seasonShown(seasonNow(day, time, start, settings.seasons));

/** The goods a merchant coming off the boat on this day brings (null: it's winter, nobody comes). */
export function merchantSeason(
  day: number,
  start: Season,
  settings: MerchantDaySettings,
): MerchantSeason | null {
  const season = seasonAt(day, settings.boat.mooredAt, start, settings);
  return season === 'winter' ? null : season;
}

/** Does the boat sail on this day, morning and evening both (no snow by then)? */
function boatBothWays(day: number, start: Season, settings: MerchantDaySettings): boolean {
  return (
    boatDay(day, settings.boat) &&
    merchantSeason(day, start, settings) !== null &&
    seasonAt(day, settings.visitor.evening.goneAt, start, settings) !== 'winter'
  );
}

/**
 * Is today the season's merchant day? The first of its boat days without a visitor on it (one new
 * face at a time), or else simply the first.
 */
export function merchantDay(day: number, start: Season, settings: MerchantDaySettings): boolean {
  if (day < 0 || !boatBothWays(day, start, settings)) return false;
  const length = Math.max(1, settings.seasons.lengthDays);
  const first = day - (day % length);
  const boats = Array.from({ length }, (_, i) => first + i).filter((d) =>
    boatBothWays(d, start, settings),
  );
  const alone = boats.find((d) => !visitorDay(d, settings.boat, settings.visitor));
  return day === (alone ?? boats[0]);
}

/** Open ground kept round the stall: room to walk by behind the merchant and the customers. */
const ROUND = { left: 1, right: 2, above: 2, below: 2 } as const;

/**
 * The stall's place: the nearest to `around` (the well) with open ground all round, none of it in
 * `keepClear`, that can be walked to from `landing`. Null where there is no room.
 */
export function merchantStall(
  world: World,
  roam: ReadonlySet<number>,
  around: TilePoint,
  landing: TilePoint,
  keepClear: ReadonlySet<number>,
  reachTiles: number,
): MerchantStall | null {
  const reached = floodFill(world, [toIndex(world, landing.x, landing.y)], (i) => roam.has(i));
  const free = (x: number, y: number): boolean => {
    if (!isInBounds(world, x, y)) return false;
    const i = toIndex(world, x, y);
    return reached[i] === 1 && world.blocked[i] === 0 && !keepClear.has(i);
  };
  const roomAt = (x: number, y: number): boolean => {
    for (let ty = y - ROUND.above; ty <= y + ROUND.below; ty++) {
      for (let tx = x - ROUND.left; tx <= x + ROUND.right; tx++) if (!free(tx, ty)) return false;
    }
    return true;
  };
  let best: { x: number; y: number; distance: number } | null = null;
  for (let y = around.y - reachTiles; y <= around.y + reachTiles; y++) {
    for (let x = around.x - reachTiles; x <= around.x + reachTiles; x++) {
      const distance = Math.hypot(x + 0.5 - around.x, y - around.y);
      if (distance > reachTiles || (best && distance >= best.distance)) continue;
      if (roomAt(x, y)) best = { x, y, distance };
    }
  }
  if (!best) return null;
  const { x, y } = best;
  const at = (dx: number, dy: number, facing: 'up' | 'down'): Errand => ({
    goal: { x: x + dx, y: y + dy },
    facing,
    bench: null,
    goInside: false,
  });
  return {
    tiles: [
      { x, y },
      { x: x + 1, y },
    ],
    counter: at(0, -1, 'down'),
    fronts: [at(0, 1, 'up'), at(1, 1, 'up')],
  };
}

/** A villager over at the stall (or on the way): at which end of the counter, and for how long. */
export interface Looker {
  readonly id: number;
  end: 0 | 1;
  /** Seconds on the way, and seconds looking. */
  away: number;
  looked: number;
  /** Still after a look this step (not called off to something else). */
  keen: boolean;
}

/** Who is having a look, and who has had theirs today. */
export interface Lookers {
  now: Looker[];
  readonly done: Set<number>;
}

export const createLookers = (): Lookers => ({ now: [], done: new Set() });

/** Busy with something they'd not leave: the shopping, the washing. */
const BUSY: ReadonlySet<Activity> = new Set<Activity>(['shop', 'laundry', 'tea', 'home']);

/** Bringing something: that comes first, until they're there with it. */
const CARRYING: ReadonlySet<Activity> = new Set<Activity>(['firewood']);
const busy = (v: Villager): boolean =>
  v.hidden || BUSY.has(v.activity) || (CARRYING.has(v.activity) && !v.atErrand);

const sameTile = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

/**
 * One step of a villager's look at the stall while it is `open`: over to a free end of the counter
 * once it is their time and they aren't busy, a good look, and room for the next. The other end if
 * you (`player`) stand at theirs. Null: not now.
 */
export function browseErrand(
  stall: MerchantStall,
  lookers: Lookers,
  villager: Villager,
  time: number,
  open: boolean,
  player: TilePoint | null,
  stepSeconds: number,
  settings: IslandConfig['merchant'],
): Errand | null {
  const guest = settings.guests.find(({ role }) => role === villager.role);
  if (!guest || !open || time < guest.from || lookers.done.has(villager.id)) return null;
  const taken = (end: 0 | 1): boolean =>
    lookers.now.some((l) => l.end === end && l.id !== villager.id) ||
    (player !== null && sameTile(stall.fronts[end].goal, player));
  let looker = lookers.now.find((l) => l.id === villager.id);
  if (!looker) {
    const end = taken(0) ? 1 : 0;
    // (Not worth setting out once it is nearly time to pack.)
    const late = time > settings.sells[1] - settings.lastCall;
    if (late || taken(end) || busy(villager)) return null;
    looker = { id: villager.id, end, away: 0, looked: 0, keen: true };
    lookers.now.push(looker);
  }
  looker.keen = true;
  const there = villager.activity === 'browse' && villager.atErrand;
  if (there) looker.looked += stepSeconds;
  else {
    looker.away += stepSeconds;
    const other = looker.end === 0 ? 1 : 0;
    if (taken(looker.end) && !taken(other)) looker.end = other;
  }
  if (looker.looked >= settings.lookSeconds || looker.away >= settings.giveUpSeconds) {
    lookers.now = lookers.now.filter((l) => l !== looker);
    lookers.done.add(villager.id);
    return null;
  }
  return stall.fronts[looker.end];
}

/** Before each step: whoever was called off to something else gives up their place. */
export function keepKeen(lookers: Lookers): void {
  lookers.now = lookers.now.filter((l) => l.keen);
  for (const looker of lookers.now) looker.keen = false;
}
