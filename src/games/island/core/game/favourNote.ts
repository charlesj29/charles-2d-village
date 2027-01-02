// What you see of a favour: the mark over somebody's head, and the note under the clock (what to do for
// whom, who that is, where they are just now, and which way).
import type { IslandConfig } from '../config';
import {
  FAVOURS,
  ITEM_NAMES,
  TO_FETCH,
  WHERE_NOW,
  type FavourItem,
  type NeighbourlyRole,
} from '../content/favours';
import { firstName } from '../content/speakers';
import { WHERE_TO_GET, WHO_THEY_ARE } from '../content/whereabouts';
import type { Villager } from '../entities/villager';
import { headingTo, type Heading } from '../systems/compass';
import { broughtFor, isNeighbourly, openFavour } from './favourRound';
import { favourGoal, landmarkNear, whereIs } from './favourWay';
import { outThere } from './daysOut';
import { onIsland, playerTile, type GameState } from './gameState';

/** The little mark over somebody's head: they could use a hand (once you are near), or it's for them. */
export function favourMark(
  state: GameState,
  villager: Villager,
  config: IslandConfig,
): 'ask' | 'parcel' | null {
  const { role } = villager;
  if (!isNeighbourly(role) || villager.chat?.aloud || state.dialog) return null;
  if (broughtFor(state, role)) return 'parcel';
  const { player } = state;
  const near = config.favours.markTiles * config.map.tileSizePx;
  if (Math.hypot(villager.x - player.x, villager.y - player.y) > near) return null;
  return openFavour(state, role, config) ? 'ask' : null;
}

export interface FavourNote {
  /** What to do for whom: "Fresh loaf for Old Tom". */
  readonly what: string;
  readonly item: FavourItem;
  /** Whose face to look for (null: it is still to be fetched). */
  readonly face: NeighbourlyRole | null;
  /** Who that is, in a few words (nothing while you're fetching). */
  readonly who: string | null;
  /** Where they are now, or where to get it (null: nowhere in particular). */
  readonly where: string | null;
  /** Which way (null indoors, or when you're nearly there). */
  readonly heading: Heading | null;
  /** You're being walked there. */
  readonly walking: boolean;
}

/** The favour you're on, for the note under the clock (null: none). */
export function favourNote(state: GameState, config: IslandConfig): FavourNote | null {
  const { active, walk } = state.favours;
  if (!active || !config.favours.enabled) return null;
  const { to, item, fetch } = FAVOURS[active.id];
  const toFetch = active.step === 'fetch' ? fetch : undefined;
  const from = playerTile(state, config.map.tileSizePx);
  const goal = onIsland(state) ? favourGoal(state, config)?.tile : null;
  const away = goal ? Math.hypot(goal.x - from.x, goal.y - from.y) : 0;
  const heading = goal && away > config.favours.nearTiles ? headingTo(from, goal) : null;
  const shared = { item, heading, walking: walk !== null };
  if (toFetch) {
    const what = `${TO_FETCH[toFetch]} for ${firstName(to)}`;
    return { ...shared, what, face: null, who: null, where: WHERE_TO_GET[toFetch] };
  }
  const { tile, place } = whereIs(state, to, config);
  const near =
    outThere(state, to) ??
    (tile && !place ? landmarkNear(state, tile, config.favours.landmarkTiles) : null);
  return {
    ...shared,
    what: `${ITEM_NAMES[item]} for ${firstName(to)}`,
    face: to,
    who: WHO_THEY_ARE[to],
    where: place ? WHERE_NOW[place] : near,
  };
}
