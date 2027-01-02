// Lending the villagers a hand, as you play it: who could use one today, saying yes by talking to them,
// fetching or carrying something, and handing it over (face to face, or at the door of whoever is at
// home). The favours and friendships themselves are in systems/favours.ts.
import type { TilePoint } from '@/shared/engine/grid';
import type { IslandConfig } from '../config';
import {
  ALL_ASLEEP,
  FAVOURS,
  gotIt,
  STILL_FETCHING,
  stillLookingFor,
  type Favour,
  type FavourId,
  type FetchItem,
  type NeighbourlyRole,
  SHELLS,
} from '../content/favours';
import { FRIEND_WORDS, NEIGHBOURLY_ROLES } from '../content/neighbourly';
import type { FishId } from '../content/fish';
import type { ShoreFindId } from '../content/shore';
import { firstName } from '../content/speakers';
import type { Villager } from '../entities/villager';
import {
  befriend,
  favoursOfTheDay,
  finish,
  kindnesses,
  makesFriends,
  takeOn,
} from '../systems/favours';
import type { Dialog } from '../systems/interaction';
import { didFavour } from '../systems/noticing';
import { seasonShown } from '../systems/seasons';
import { BAKERY_MAP } from '../world/bakery';
import { OBJECT_REGISTRY } from '../world/objects';
import { getDoorFrontTile, type WorldObject } from '../world/world';
import { seasonOf, villageTime, type GameState } from './gameState';
import { doorLocked, ISLAND_MAP } from './mapTravel';
import { applesRipe } from './orchardLife';

const isSame = (a: TilePoint, b: TilePoint): boolean => a.x === b.x && a.y === b.y;
export const isNeighbourly = (role: string): role is NeighbourlyRole =>
  (NEIGHBOURLY_ROLES as readonly string[]).includes(role);

/** Everybody on this island you could get to know, in the journal's order. */
export function neighbourlyHere(state: GameState): NeighbourlyRole[] {
  const here = new Set<string>(state.villagers.map((v) => v.role));
  if (state.inn.shift) here.add('innkeeper');
  return NEIGHBOURLY_ROLES.filter((role) => here.has(role));
}

export const isFriend = (state: GameState, role: string, config: IslandConfig): boolean =>
  isNeighbourly(role) && kindnesses(state.favours.done, role) >= config.favours.friendAfter;

/** Nobody asks anything of you on a tour, or while the keeper is still offering you one. */
const isAsking = (state: GameState, config: IslandConfig): boolean =>
  config.favours.enabled && !state.quickTour && !state.tour;

/** Could it be had on this island today? */
function canBeHad(state: GameState, item: FetchItem, config: IslandConfig): boolean {
  switch (item) {
    case 'apple':
      return state.orchard.planted && applesRipe(seasonShown(seasonOf(state, config)));
    case 'bun':
      return state.bakery.shift !== null;
    case 'shell':
      return state.shore.finds.some((find) => !find.taken && SHELLS.has(find.kind));
    case 'fish':
      return state.routinePlaces.dock !== null && !state.lakeIce.frozen;
  }
}

function isPossible(state: GameState, id: FavourId, config: IslandConfig): boolean {
  const favour: Favour = FAVOURS[id];
  const here = neighbourlyHere(state);
  const season = seasonShown(seasonOf(state, config));
  return (
    here.includes(favour.from) &&
    here.includes(favour.to) &&
    (favour.seasons?.includes(season) ?? true) &&
    (!favour.fetch || canBeHad(state, favour.fetch, config))
  );
}

/** Who still could use a hand today, by first name (for the notice board). */
export function openFavours(state: GameState, config: IslandConfig): string[] {
  const { active, today } = state.favours;
  if (active || !isAsking(state, config)) return [];
  return today.map((id) => firstName(FAVOURS[id].from));
}

/** A friend's hello, in turn with their usual one (undefined: not this time, or not friends yet). */
export function friendHello(
  state: GameState,
  { role, timesTalked }: Villager,
  config: IslandConfig,
): string | undefined {
  if (!isNeighbourly(role) || !isFriend(state, role, config) || timesTalked % 2 !== 0) {
    return undefined;
  }
  const { hellos } = FRIEND_WORDS[role];
  return hellos[(timesTalked / 2) % hellos.length];
}

/** One step: each new day somebody else could use a hand. */
export function stepFavours(state: GameState, config: IslandConfig): void {
  const { favours, day } = state;
  if (!state.dialog) favours.doorHeld = null;
  if (!config.favours.enabled || favours.plannedFor === day) return;
  favours.plannedFor = day;
  const { active } = favours;
  if (active?.step === 'fetch') {
    const old = day - active.since >= config.favours.lapseDays;
    if (old || !isPossible(state, active.id, config)) favours.active = null;
  }
  favours.today = favoursOfTheDay(
    favours.done,
    (id) => id !== favours.active?.id && isPossible(state, id, config),
    state.world.generationSeed,
    day,
    config.favours,
  );
}

/** What this villager would ask of you now (null: nothing, or your hands are full with another). */
export function openFavour(
  state: GameState,
  role: NeighbourlyRole,
  config: IslandConfig,
): FavourId | null {
  const { active, today } = state.favours;
  if (active || !isAsking(state, config)) return null;
  return today.find((id) => FAVOURS[id].from === role) ?? null;
}

/** What you have with you for them, if anything. */
export function broughtFor(state: GameState, role: string): FavourId | null {
  const { active } = state.favours;
  return active?.step === 'bring' && FAVOURS[active.id].to === role ? active.id : null;
}

/** Their thanks, and (if this is what does it) that you are friends now. */
function thanksPages(state: GameState, id: FavourId, config: IslandConfig): string[] {
  const { to, thanks } = FAVOURS[id];
  const friends = makesFriends(state.favours.done, id, to, config.favours.friendAfter);
  return friends ? [thanks, FRIEND_WORDS[to].made] : [thanks];
}

/** What talking to somebody comes to, when there is a favour (or a new friendship) to talk about. */
export type FavourTalk =
  | { readonly kind: 'thanks' | 'friends' | 'waiting'; readonly pages: readonly string[] }
  | { readonly kind: 'ask'; readonly id: FavourId; readonly pages: readonly string[] };

export function favourTalk(
  state: GameState,
  villager: Villager,
  greeting: string,
  config: IslandConfig,
): FavourTalk | null {
  const { role } = villager;
  const { active, unsaid } = state.favours;
  if (!config.favours.enabled || !isNeighbourly(role)) return null;
  const brought = broughtFor(state, role);
  if (brought) return { kind: 'thanks', pages: thanksPages(state, brought, config) };
  if (unsaid.has(role)) return { kind: 'friends', pages: [FRIEND_WORDS[role].made] };
  if (active && FAVOURS[active.id].from === role) {
    const { to } = FAVOURS[active.id];
    const line = active.step === 'fetch' ? STILL_FETCHING : stillLookingFor(firstName(to));
    return { kind: 'waiting', pages: [line] };
  }
  const id = openFavour(state, role, config);
  return id && { kind: 'ask', id, pages: [greeting, ...FAVOURS[id].ask] };
}

/** It is theirs now: a heart, and word gets round. */
function handOver(state: GameState, to: Villager, config: IslandConfig): void {
  const { active } = state.favours;
  if (!active) return;
  const { from } = FAVOURS[active.id];
  const involved = state.villagers.filter((v) => v.role === from || v.id === to.id);
  didFavour(
    state.deeds,
    firstName(to.role),
    [to.id, ...involved.map((v) => v.id)],
    state.day + state.timeOfDay,
  );
  finish(state.favours, config.favours.friendAfter);
  to.bubble = { kind: 'heart', seconds: config.favours.heartSeconds };
}

/** You've just opened that talk: what comes of it. */
export function afterFavourTalk(
  state: GameState,
  villager: Villager,
  talk: FavourTalk,
  config: IslandConfig,
): void {
  if (talk.kind === 'thanks') handOver(state, villager, config);
  else if (talk.kind === 'ask') takeOn(state.favours, talk.id, state.day);
  else if (talk.kind === 'friends' && isNeighbourly(villager.role)) {
    befriend(state.favours, villager.role);
    villager.bubble = { kind: 'heart', seconds: config.favours.heartSeconds };
  }
}

/** You have something they're waiting for: a word about it, to go with the catch or the find. */
export function gotForSomebody(state: GameState, item: FetchItem): string | null {
  const { active } = state.favours;
  if (active?.step !== 'fetch' || FAVOURS[active.id].fetch !== item) return null;
  active.step = 'bring';
  return gotIt(item, firstName(FAVOURS[active.id].to));
}

export const gotShell = (state: GameState, id: ShoreFindId): string | null =>
  SHELLS.has(id) ? gotForSomebody(state, 'shell') : null;
export const gotFish = (state: GameState, id: FishId): string | null =>
  id === 'boot' ? null : gotForSomebody(state, 'fish');

export const isAsleep = (state: GameState, config: IslandConfig): boolean => {
  const time = villageTime(state);
  return time >= config.villageNight.lightsOutFrom || time < config.villageNight.wakeAt;
};

/** The villager at home behind this door (or upstairs, at the bakery's counter), if it's for them. */
function atHomeFor(state: GameState, object: WorldObject, config: IslandConfig): Villager | null {
  const { active } = state.favours;
  if (active?.step !== 'bring') return null;
  const who = state.villagers.find((v) => v.role === FAVOURS[active.id].to);
  if (!who?.hidden) return null;
  const door = who.indoorsAt ?? who.door;
  if (object.kind === 'bakery_counter') {
    const island = state.maps.get(ISLAND_MAP) ?? state.world;
    const shop = island.objects.find((o) => o.kind === 'house_bakery');
    return shop && isSame(getDoorFrontTile(shop), door) ? who : null;
  }
  const { door: hasDoor, interior } = OBJECT_REGISTRY[object.kind];
  if (!hasDoor || !isSame(getDoorFrontTile(object), door)) return null;
  // (Where you can walk in, you do.)
  return interior && !doorLocked(state, object, config) ? null : who;
}

/** What a thing comes to, when it's part of a favour: an apple to pick, a door to knock at. */
export interface FavourThing {
  readonly kind: 'take' | 'knock' | 'asleep';
  readonly dialog: Pick<Dialog, 'pages' | 'from'>;
}

export function favourThing(
  state: GameState,
  object: WorldObject,
  config: IslandConfig,
): (FavourThing & { readonly item?: FetchItem; readonly who?: Villager }) | null {
  const { active } = state.favours;
  if (!active) return null;
  const wanted = active.step === 'fetch' ? FAVOURS[active.id].fetch : undefined;
  const source = object.kind === 'tree_apple' ? 'apple' : 'bun';
  if (object.kind === 'tree_apple' || object.kind === 'bakery_counter') {
    if (wanted === source && canBeHad(state, source, config)) {
      const page = gotIt(source, firstName(FAVOURS[active.id].to));
      return { kind: 'take', item: source, dialog: { pages: [page] } };
    }
  }
  const who = atHomeFor(state, object, config);
  if (!who) return null;
  if (isAsleep(state, config) && state.mapId !== BAKERY_MAP) {
    return { kind: 'asleep', dialog: { pages: [ALL_ASLEEP] } };
  }
  const pages = thanksPages(state, active.id, config);
  return { kind: 'knock', who, dialog: { pages, from: { kind: 'villager', villager: who } } };
}

/** You do it: take it, or hand it over at the door. */
export function doFavourThing(
  state: GameState,
  object: WorldObject,
  config: IslandConfig,
): FavourThing | null {
  const thing = favourThing(state, object, config);
  if (!thing) return null;
  if (thing.item) gotForSomebody(state, thing.item);
  if (thing.who) {
    handOver(state, thing.who, config);
    if (state.mapId === ISLAND_MAP) state.favours.doorHeld = getDoorFrontTile(object);
  }
  return thing;
}
