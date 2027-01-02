// Days out in the game: who is off to the lookout, the woods, the beach or the sheep today, the stops they
// make there (a swim, too), and the walk home again. And what there is for you: a place on the rug or on
// a towel, something to pick among the trees, and a look at the painting.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import { BARE_PATCH, EASEL_PAGES, OUT_THERE, PICKINGS, type DayOutTo } from '../content/daysOut';
import type { Errand, Outing, Villager, VillagerRole } from '../entities/villager';
import type { DayOutPlaces } from '../systems/dayOutPlaces';
import { RUG_TILES } from '../systems/dayOutPlaces';
import { duringTimes } from '../systems/dayNight';
import { sitOnGround } from '../systems/seat';
import { seasonShown, type Season } from '../systems/seasons';
import { stepSwimmer, type Swimmer } from '../systems/swim';
import { onIsland, playerTile, seasonOf, type GameState } from './gameState';
import { ISLAND_MAP } from './mapTravel';

type Settings = IslandConfig['daysOut'];

/** Somebody out for the day: where, and which stop they are at. */
interface Trip {
  readonly to: DayOutTo;
  stop: number;
  stayed: number;
  walked: number;
}

export interface DaysOut {
  readonly places: DayOutPlaces;
  /** Who is out (by villager id), who is on the way home from it, and who is in the sea. */
  readonly trips: Map<number, Trip>;
  readonly homeward: Set<number>;
  readonly swimmers: Map<number, Swimmer>;
  /** Which patches in the woods you have picked today. */
  readonly picked: Set<number>;
  pickedOn: number;
  /** What is set up: the parasols and towels, and the easel (with how far the picture is, 0..1). */
  parasols: boolean;
  easel: boolean;
  painted: number;
}

export const createDaysOut = (places: DayOutPlaces): DaysOut => ({
  places,
  trips: new Map(),
  homeward: new Set(),
  swimmers: new Map(),
  picked: new Set(),
  pickedOn: 0,
  parasols: false,
  easel: false,
  painted: 0,
});

/** What an activity out there is called. */
export const ACTIVITY_OF = {
  lookout: 'paint',
  woods: 'forage',
  beach: 'beach',
  meadow: 'herd',
} as const;

const OUT: ReadonlySet<string> = new Set(Object.values(ACTIVITY_OF));

const same = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;

const seasonNow = (state: GameState, config: IslandConfig): Season =>
  seasonShown(seasonOf(state, config));

/** The stops somebody makes there: the \`nth\` of those who go. */
export function stopsAt(
  places: DayOutPlaces,
  to: DayOutTo,
  nth: number,
  season: Season,
): readonly Errand[] {
  const { lookout, woods, beach, meadow } = places;
  // (Each begins somewhere else on the round.)
  const from = <T>(stops: readonly T[], first: number): T[] => [
    ...stops.slice(first),
    ...stops.slice(0, first),
  ];
  const half = (count: number): number => (nth % 2) * Math.floor(count / 2);
  switch (to) {
    case 'lookout':
      return lookout ? [nth === 0 ? lookout.painter : lookout.company] : [];
    case 'woods':
      return from(
        woods.map((patch) => patch.from),
        half(woods.length),
      );
    case 'meadow':
      return from(meadow?.minder ?? [], half(meadow?.minder.length ?? 0));
    case 'beach': {
      const towel = beach?.sun?.towels[nth % 2];
      if (season !== 'summer' || !towel)
        return from(beach?.comb ?? [], half(beach?.comb.length ?? 0));
      return from(beach.swim ? [towel, beach.swim.shore] : [towel], beach.swim ? nth % 2 : 0);
    }
  }
}

/** Where today takes this villager, and until when (null: nowhere). */
function tripOf(
  day: number,
  { role }: Villager,
  { trips }: Settings,
): { to: DayOutTo; nth: number; during: readonly [number, number] } | null {
  for (const { to, who, during } of trips[day % Math.max(1, trips.length)] ?? []) {
    const nth = who.indexOf(role);
    if (nth >= 0) return { to, nth, during };
  }
  return null;
}

/** Where somebody is on their day out, in a few words (null: not there, or only on the way). */
export function outThere(state: GameState, role: VillagerRole): string | null {
  const who = state.villagers.find((v) => v.role === role);
  const trip = who && state.daysOut.trips.get(who.id);
  // (Called away to a meal outdoors, they aren't there any more.)
  const there =
    trip && who.activity === ACTIVITY_OF[trip.to] && (who.atErrand || swimmingNow(state, who));
  return there ? OUT_THERE[trip.to] : null;
}

/** Who goes where today, for the notice board (what is still to come, or on now). */
export function tripsToday(
  state: GameState,
  time: number,
  { daysOut: { enabled, trips } }: IslandConfig,
): { readonly to: DayOutTo; readonly who: readonly VillagerRole[] }[] {
  const { lookout, woods, beach, meadow } = state.daysOut.places;
  const room = { lookout: lookout !== null, woods: woods.length > 0, beach, meadow };
  const lives = (role: VillagerRole): boolean => state.villagers.some((v) => v.role === role);
  return (enabled ? (trips[state.day % Math.max(1, trips.length)] ?? []) : [])
    .filter(({ to, during }) => Boolean(room[to]) && time < during[1])
    .map(({ to, who }) => ({ to, who: who.filter(lives) }))
    .filter(({ who }) => who.length > 0);
}

export interface OutdoorDay {
  readonly time: number;
  readonly raining: boolean;
  /** A meal outdoors this afternoon: back in time for it. */
  readonly eatingOut: boolean;
  /** Something on this evening that is a long walk, or starts early. */
  readonly earlyEvening: boolean;
  /** What their own day says now. */
  readonly scheduled: string;
}

/** In the sea: nothing else comes first till they are out again. */
export const swimmingNow = (state: GameState, villager: Villager): boolean =>
  state.daysOut.swimmers.has(villager.id);

/**
 * Where a day out takes this villager now: the stop they are at, or the walk back to the village.
 * (Called once a step for each.)
 */
export function dayOutFor(
  state: GameState,
  villager: Villager,
  day: OutdoorDay,
  stepSeconds: number,
  config: IslandConfig,
): Outing | null {
  const { daysOut: settings } = config;
  const out = state.daysOut;
  const plan = settings.enabled ? tripOf(state.day, villager, settings) : null;
  const trip = out.trips.get(villager.id);
  const t = day.time - Math.floor(day.time);
  const until =
    plan &&
    Math.min(
      plan.during[1],
      day.eatingOut ? settings.backForLunch : 1,
      day.earlyEvening ? settings.backForEvening : 1,
    );
  const going =
    plan !== null &&
    until !== null &&
    !day.raining &&
    t >= plan.during[0] &&
    t < (trip ? until : until - settings.lastCall);
  const stops = going ? stopsAt(out.places, plan.to, plan.nth, seasonNow(state, config)) : [];
  if (!going || stops.length === 0) {
    if (trip) {
      out.trips.delete(villager.id);
      out.homeward.add(villager.id);
    }
    return walkBack(state, villager, day.scheduled, config);
  }
  const now = trip ?? { to: plan.to, stop: 0, stayed: 0, walked: 0 };
  if (!trip) out.trips.set(villager.id, now);
  out.homeward.delete(villager.id);
  const stop = stops[now.stop % stops.length];
  if (!stop) return null;
  const there =
    villager.atErrand && villager.errand !== null && same(villager.errand.goal, stop.goal);
  if (!there) now.walked += stepSeconds;
  else if (!villager.talking && !swimmingNow(state, villager)) now.stayed += stepSeconds;
  // (Somebody in the way there: on to the next.)
  const done = now.stayed >= settings.staySeconds || now.walked >= settings.giveUpSeconds;
  const swims = out.swimmers.has(villager.id);
  if (done && !swims && stops.length > 1)
    Object.assign(now, { stop: now.stop + 1, stayed: 0, walked: 0 });
  const next = stops[now.stop % stops.length] ?? stop;
  return { activity: ACTIVITY_OF[plan.to], errand: next };
}

/**
 * Home again. Whoever has something to do goes straight to it; whoever has nothing to do strolls only
 * about the village, so they walk back there first.
 */
function walkBack(
  state: GameState,
  villager: Villager,
  scheduled: string,
  config: IslandConfig,
): Outing | null {
  const { homeward } = state.daysOut;
  if (!homeward.has(villager.id)) return null;
  const world = state.maps.get(ISLAND_MAP) ?? state.world;
  const tile = config.map.tileSizePx;
  const here = toIndex(world, Math.floor(villager.x / tile), Math.floor(villager.y / tile));
  // (Or straight to wherever everybody is this evening.)
  const arrived = villager.atErrand && !OUT.has(villager.activity);
  if (villager.hidden || villager.home.has(here) || arrived) {
    homeward.delete(villager.id);
    return null;
  }
  const { mingle } = state.routinePlaces;
  const back = mingle[villager.id % Math.max(1, mingle.length)];
  if (scheduled !== 'wander' || !back) return null;
  const errand = { goal: back.tile, facing: back.facing, bench: null, goInside: false };
  return { activity: 'stroll', errand };
}

/** They step out on the way there and back: it is a long walk. */
export const onALongWalk = (state: GameState, { id, atErrand }: Villager): boolean =>
  !atErrand && (state.daysOut.trips.has(id) || state.daysOut.homeward.has(id));

/** At the water's edge in the swimming season, one at a time: in they go. True while they are in the sea. */
export function stepSwim(
  state: GameState,
  villager: Villager,
  stepSeconds: number,
  config: IslandConfig,
): boolean {
  const { swimmers, places, trips } = state.daysOut;
  const water = places.beach?.swim;
  if (!water) return false;
  let swimmer = swimmers.get(villager.id);
  if (!swimmer) {
    const ready =
      villager.activity === 'beach' &&
      villager.atErrand &&
      villager.errand === water.shore &&
      swimmers.size === 0 &&
      !villager.talking &&
      // (Just out again, and stopped for a word: not straight back in.)
      !villager.chat &&
      (trips.get(villager.id)?.stayed ?? Infinity) < config.daysOut.staySeconds &&
      seasonNow(state, config) === 'summer';
    if (!ready) return false;
    swimmer = { swum: 0, depth: 0 };
    swimmers.set(villager.id, swimmer);
  }
  const tile = config.map.tileSizePx;
  if (stepSwimmer(villager, swimmer, water, stepSeconds, config.daysOut, tile)) {
    swimmers.delete(villager.id);
    const trip = trips.get(villager.id);
    // (Once is enough: on to the towel.)
    if (trip) trip.stayed = config.daysOut.staySeconds;
  }
  return true;
}

/** Far enough off that you don't see it come or go. */
function unseen(state: GameState, tile: TilePoint, config: IslandConfig): boolean {
  if (!onIsland(state)) return true;
  const you = playerTile(state, config.map.tileSizePx);
  return Math.max(Math.abs(you.x - tile.x), Math.abs(you.y - tile.y)) >= config.daysOut.unseenTiles;
}

/** One step of what is set up out there, and of what you have picked. */
export function stepDaysOut(
  state: GameState,
  time: number,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const out = state.daysOut;
  if (out.pickedOn !== state.day) {
    out.pickedOn = state.day;
    out.picked.clear();
  }
  const sun = out.places.beach?.sun;
  if (sun) {
    const wanted =
      config.daysOut.enabled &&
      seasonNow(state, config) === 'summer' &&
      duringTimes(time, config.daysOut.parasols);
    // (Nor are they taken down over you.)
    const sitting = sitsAt(state, sun.yours, config);
    if (wanted !== out.parasols && !sitting && unseen(state, sun.yours, config))
      out.parasols = wanted;
  }
  const { lookout } = out.places;
  if (!lookout) return;
  const painter = state.villagers.find(
    (v) => v.activity === 'paint' && v.atErrand && v.errand === lookout.painter,
  );
  const settled = state.villagers.some((v) => v.activity === 'paint' && v.atErrand);
  if (painter) {
    if (!out.easel) out.painted = 0;
    out.painted = Math.min(1, out.painted + stepSeconds / config.daysOut.paintSeconds);
  }
  // (Never on your toes.)
  const inTheWay = onIsland(state) && same(playerTile(state, config.map.tileSizePx), lookout.easel);
  if (settled && !out.easel) out.easel = !inTheWay;
  else if (settled) return;
  else if (
    out.easel &&
    !sitsAt(state, lookout.yours, config) &&
    unseen(state, lookout.easel, config)
  ) {
    out.easel = false;
  }
}

function sitsAt(state: GameState, place: TilePoint, config: IslandConfig): boolean {
  return (
    onIsland(state) &&
    state.player.sitting?.onGround === true &&
    same(playerTile(state, config.map.tileSizePx), place)
  );
}

/** What stands there now that one has to walk round: the easel and the parasols' poles. */
export function dayOutStands({ daysOut }: GameState): TilePoint[] {
  const { easel, parasols, places } = daysOut;
  return [
    ...(easel && places.lookout ? [places.lookout.easel] : []),
    ...(parasols ? (places.beach?.sun?.parasols ?? []) : []),
  ];
}

/** Your place on the rug or the towel, if this tile belongs to it and it is out (null: nothing to sit on here). */
export function groundSeatAt(state: GameState, tile: TilePoint): TilePoint | null {
  if (state.mapId !== ISLAND_MAP) return null;
  const { easel, parasols, places } = state.daysOut;
  const { lookout } = places;
  if (easel && lookout) {
    const { x, y } = lookout.rug;
    if (tile.x >= x && tile.y >= y && tile.x < x + RUG_TILES && tile.y < y + RUG_TILES) {
      return lookout.yours;
    }
  }
  const sun = places.beach?.sun;
  if (!parasols || !sun) return null;
  const onTowel = tile.x === sun.yours.x && (tile.y === sun.yours.y || tile.y === sun.yours.y - 1);
  return onTowel ? sun.yours : null;
}

/** Down you sit, beside them. */
export function sitOnTheGround(state: GameState, seat: TilePoint, tileSizePx: number): void {
  const sun = state.daysOut.places.beach?.sun;
  const facing = sun && same(seat, sun.yours) ? sun.facing : 'down';
  sitOnGround(state.player, (seat.x + 0.5) * tileSizePx, (seat.y + 0.5) * tileSizePx, facing);
}

/** The patch growing on this tile, if you haven't picked it today. */
export function patchAt(state: GameState, tile: TilePoint): number | null {
  if (state.mapId !== ISLAND_MAP) return null;
  const { places, picked } = state.daysOut;
  const nth = places.woods.findIndex((patch) => same(patch.tile, tile));
  return nth < 0 || picked.has(nth) ? null : nth;
}

/** You pick a few: what you see, in words. */
export function pickPatch(state: GameState, patch: number, config: IslandConfig): string[] {
  const { picked, places } = state.daysOut;
  const { lines, last } = PICKINGS[seasonNow(state, config)];
  const line = lines[picked.size % lines.length] ?? BARE_PATCH;
  picked.add(patch);
  return picked.size === places.woods.length ? [line, last] : [line];
}

/** The painting on the easel, if it is on this tile. */
export function easelPages(state: GameState, tile: TilePoint): readonly string[] | null {
  const { easel, places, painted } = state.daysOut;
  if (state.mapId !== ISLAND_MAP || !easel || !places.lookout) return null;
  if (!same(places.lookout.easel, tile)) return null;
  return [EASEL_PAGES[easelStage(painted)]];
}

/** How far the picture is: just begun, half done, or finished. */
export const easelStage = (painted: number): 0 | 1 | 2 =>
  painted < 0.3 ? 0 : painted < 0.85 ? 1 : 2;
