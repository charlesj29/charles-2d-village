// Remembering the visit between sessions (the UI keeps it in the browser): where you were on the
// home island and the island's clock, and your journal: fish, shore finds and moments, the apples you've picked, how well the animals know you, and the favours you've done the villagers (yours on every island). What comes
// back is checked before it's trusted: a place that isn't open ground any more, or anything that
// doesn't look right, is just left out. Pure: plain data in and out; storage is the UI's.
import { hitboxAt, type Direction } from '../entities/player';
import type { IslandConfig } from '../config';
import { FISH_IDS, type FishId } from '../content/fish';
import { POT_STAGES } from '../content/gardenerHouse';
import { FRIEND_IDS, type FriendId } from '../content/petting';
import { FAVOUR_IDS, type FavourId } from '../content/favours';
import { MOMENT_IDS, type MomentId } from '../content/moments';
import { SHORE_FIND_IDS, type ShoreFindId } from '../content/shore';
import { WELCOME_BACK } from '../content/welcome';
import { SEASONS, type Season } from '../systems/seasons';
import { cameBack } from '../systems/noticing';
import { boxHitsBlocked } from '../systems/movement';
import type { GameState } from './gameState';
import type { YourPot } from './gardenerHouse';
import { ISLAND_MAP } from './mapTravel';

/** Where you were and when, on the home island. */
export interface PlaceMemory {
  readonly version: 1;
  /** Map pixels on the island (the middle of the feet). */
  readonly x: number;
  readonly y: number;
  readonly facing: Direction;
  readonly day: number;
  readonly timeOfDay: number;
  readonly seasonStart: Season;
  /** The visitor's calendar season when it was saved: the clock only carries on within it. */
  readonly calendar: Season;
  /** When it was saved, on the visitor's own clock (ms). */
  readonly savedAt?: number;
}

/** The fish journal: what you've caught, and the best the angler has heard about. */
export interface FishMemory {
  readonly version: 1;
  readonly caught: readonly (readonly [FishId, number])[];
  readonly toldAngler: FishId | null;
}

/** What you've picked up on the beach. */
export interface ShoreMemory {
  readonly version: 1;
  readonly found: readonly (readonly [ShoreFindId, number])[];
}

/** The moments you've been there to see, and how many times. */
export interface MomentsMemory {
  readonly version: 1;
  readonly seen: readonly (readonly [MomentId, number])[];
}

/** The apples you've picked (they fill the bowl at the cottage). */
export interface OrchardMemory {
  readonly version: 1;
  readonly picked: number;
}

/** How many times you've stroked the cat and the puppy, and fed the ducks. */
export interface FriendsMemory {
  readonly version: 1;
  readonly times: Readonly<Record<FriendId, number>>;
}

/** The favours you've done, and how many times (the friendships are counted from them). */
export interface FavoursMemory {
  readonly version: 1;
  readonly done: readonly (readonly [FavourId, number])[];
}

/** What you've left behind in other people's rooms: how far your pot has come, your name in the guest book. */
export interface RoomsMemory {
  readonly version: 1;
  readonly pot: YourPot;
  /** The day it was then: the pot comes on overnight, not for coming back in a minute. */
  readonly day: number;
  readonly signed: boolean;
}

const DIRECTIONS: readonly string[] = ['down', 'up', 'left', 'right'];
/** Don't carry an absurd day count over (a broken save): this many days at most. */
const MOST_DAYS = 100_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isSeason = (value: unknown): value is Season =>
  typeof value === 'string' && (SEASONS as readonly string[]).includes(value);
const isFish = (value: unknown): value is FishId =>
  typeof value === 'string' && (FISH_IDS as readonly string[]).includes(value);
const isMoment = (value: unknown): value is MomentId =>
  typeof value === 'string' && (MOMENT_IDS as readonly string[]).includes(value);
const isShoreFind = (value: unknown): value is ShoreFindId =>
  typeof value === 'string' && (SHORE_FIND_IDS as readonly string[]).includes(value);

const isFavour = (value: unknown): value is FavourId =>
  typeof value === 'string' && (FAVOUR_IDS as readonly string[]).includes(value);

/** Where the player is on the island (out of doors; back out of the door they went in by). */
function islandSpot(state: GameState, tileSizePx: number): { x: number; y: number } | null {
  if (state.mapId !== ISLAND_MAP) {
    const back = state.returnPoint;
    return back ? { x: (back.x + 0.5) * tileSizePx, y: (back.y + 0.5) * tileSizePx } : null;
  }
  // (Out on the ice: the last place on solid ground stays remembered.)
  if (state.player.skate) return null;
  // (Sitting, soaking or up the lookout: where they'd stand up again.)
  const sitting = state.player.sitting;
  return sitting
    ? { x: sitting.standX, y: sitting.standY }
    : { x: state.player.x, y: state.player.y };
}

export function rememberPlace(
  state: GameState,
  config: IslandConfig,
  calendar: Season,
  savedAt?: number,
): PlaceMemory | null {
  // (Not answered the keeper yet: closed now, the next visit is still the first.)
  if (state.quickTour?.phase === 'asking') return null;
  const spot = islandSpot(state, config.map.tileSizePx);
  if (!spot) return null;
  return {
    version: 1,
    x: spot.x,
    y: spot.y,
    facing: state.player.facing,
    day: state.day,
    timeOfDay: state.timeOfDay,
    seasonStart: state.seasonStart,
    calendar,
    ...(savedAt === undefined ? {} : { savedAt }),
  };
}

/**
 * Puts the player back where they were (if it's still open ground on the island), and the clock
 * as it was if the calendar's season hasn't moved on since. True if anything came back.
 */
export function recallPlace(
  state: GameState,
  memory: unknown,
  config: IslandConfig,
  calendar: Season,
): boolean {
  if (!isRecord(memory) || memory.version !== 1) return false;
  const { x, y, facing, day, timeOfDay, seasonStart } = memory;
  if (!isNumber(x) || !isNumber(y) || typeof facing !== 'string' || !DIRECTIONS.includes(facing)) {
    return false;
  }
  const island = state.maps.get(ISLAND_MAP) ?? state.world;
  const tile = config.map.tileSizePx;
  if (boxHitsBlocked(island, hitboxAt(x, y, config.player), tile)) return false;
  const { player } = state;
  player.x = x;
  player.y = y;
  player.previousX = x;
  player.previousY = y;
  player.facing = facing as Direction;
  const sameSeason = memory.calendar === calendar && isSeason(seasonStart);
  const clockOk =
    isNumber(day) && day >= 0 && day <= MOST_DAYS && isNumber(timeOfDay) && timeOfDay >= 0;
  if (sameSeason && clockOk) {
    state.day = Math.floor(day);
    state.timeOfDay = timeOfDay - Math.floor(timeOfDay);
    state.seasonStart = seasonStart;
  }
  return true;
}

export function rememberFish(state: GameState): FishMemory {
  return {
    version: 1,
    caught: [...state.fishing.caught],
    toldAngler: state.fishing.toldAngler,
  };
}

/** Your journal back as it was (anything that doesn't look like a catch is left out). */
export function recallFish(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1 || !Array.isArray(memory.caught)) return;
  for (const entry of memory.caught as unknown[]) {
    if (!Array.isArray(entry)) continue;
    const [id, count] = entry as unknown[];
    if (isFish(id) && isNumber(count) && count > 0) {
      state.fishing.caught.set(id, Math.floor(count));
    }
  }
  if (isFish(memory.toldAngler)) state.fishing.toldAngler = memory.toldAngler;
}

export function rememberShore(state: GameState): ShoreMemory {
  return { version: 1, found: [...state.shore.found] };
}

/** Your shore finds back as they were (anything that doesn't look like one is left out). */
export function recallShore(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1 || !Array.isArray(memory.found)) return;
  for (const entry of memory.found as unknown[]) {
    if (!Array.isArray(entry)) continue;
    const [id, count] = entry as unknown[];
    if (isShoreFind(id) && isNumber(count) && count > 0) {
      state.shore.found.set(id, Math.floor(count));
    }
  }
}

export function rememberMoments(state: GameState): MomentsMemory {
  return { version: 1, seen: [...state.moments.seen] };
}

/** The moments you've seen back as they were (anything that doesn't look like one is left out). */
export function recallMoments(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1 || !Array.isArray(memory.seen)) return;
  for (const entry of memory.seen as unknown[]) {
    if (!Array.isArray(entry)) continue;
    const [id, count] = entry as unknown[];
    if (isMoment(id) && isNumber(count) && count > 0) {
      state.moments.seen.set(id, Math.floor(count));
    }
  }
}

export function rememberOrchard(state: GameState): OrchardMemory {
  return { version: 1, picked: state.orchard.picked };
}

/** The apples you've picked, back as they were (not if it doesn't look like a count). */
export function recallOrchard(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1) return;
  if (isNumber(memory.picked) && memory.picked > 0) {
    state.orchard.picked = Math.floor(memory.picked);
  }
}

export function rememberFriends(state: GameState): FriendsMemory {
  return { version: 1, times: { ...state.petting.times } };
}

/** The animals know you as well as they did (anything that doesn't look like a count is left out). */
export function recallFriends(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1 || !isRecord(memory.times)) return;
  for (const id of FRIEND_IDS) {
    const times = memory.times[id];
    if (isNumber(times) && times > 0) state.petting.times[id] = Math.floor(times);
  }
}

export function rememberFavours(state: GameState): FavoursMemory {
  return { version: 1, done: [...state.favours.done] };
}

/** The villagers know you as well as they did (anything that doesn't look like a favour is left out). */
export function recallFavours(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1 || !Array.isArray(memory.done)) return;
  for (const entry of memory.done as unknown[]) {
    if (!Array.isArray(entry)) continue;
    const [id, count] = entry as unknown[];
    if (isFavour(id) && isNumber(count) && count >= 1) {
      state.favours.done.set(id, Math.floor(count));
    }
  }
}

export function rememberRooms(state: GameState): RoomsMemory {
  return {
    version: 1,
    pot: { ...state.gardenerHouse.pot },
    day: state.gardenerHouse.day,
    signed: state.guestRoom.signed,
  };
}

/** Your pot (on another day it has come on since, if you'd watered it) and your name in the book, back again. */
export function recallRooms(state: GameState, memory: unknown): void {
  if (!isRecord(memory) || memory.version !== 1) return;
  if (memory.signed === true) state.guestRoom.signed = true;
  if (!isRecord(memory.pot)) return;
  const { stage, watered } = memory.pot;
  if (!isNumber(stage) || stage < 0) return;
  const { gardenerHouse } = state;
  const { pot } = gardenerHouse;
  pot.stage = Math.min(POT_STAGES - 1, Math.floor(stage));
  pot.watered = watered === true;
  if (isNumber(memory.day)) gardenerHouse.day = Math.floor(memory.day);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Away for some days since the place was saved (`now`: the visitor's clock, ms)? Then the villagers say so. */
export function recallAbsence(
  state: GameState,
  memory: unknown,
  now: number,
  config: IslandConfig,
): void {
  if (!isRecord(memory) || !isNumber(memory.savedAt)) return;
  if (now - memory.savedAt >= config.noticing.awayDays * DAY_MS) {
    cameBack(state.deeds, state.day + state.timeOfDay);
  }
}

/** Back on the island where you left it: a word of welcome (the first message of the visit). */
export function welcomeBack(state: GameState): void {
  state.dialog = { pages: [WELCOME_BACK], page: 0 };
}
