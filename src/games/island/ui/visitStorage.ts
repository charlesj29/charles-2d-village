// Keeping the visit in the browser (see VisitMemory): read and write, and picking it back up.
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import {
  recallAbsence,
  recallFavours,
  recallFish,
  recallFriends,
  recallMoments,
  recallOrchard,
  recallPlace,
  recallRooms,
  recallShore,
  welcomeBack,
} from '../core/game/visitMemory';
import { calendarSeason } from '../core/systems/seasons';

/** Where you were on the home island, and your journal: fish, shore finds, moments, apples picked the animals' friendship and the villagers' (every island's). */
export const PLACE_KEY = 'island.visit.home';
export const FISH_KEY = 'island.fishJournal';
export const SHORE_KEY = 'island.shoreFinds';
export const MOMENTS_KEY = 'island.moments';
export const ORCHARD_KEY = 'island.orchard';
export const FRIENDS_KEY = 'island.animalFriends';
/** The favours you've done the villagers. */
export const FAVOURS_KEY = 'island.favours';
/** Your pot at Poppy's, and your name in the inn's guest book. */
export const ROOMS_KEY = 'island.rooms';
/** The keeper has offered the quick tour, and had an answer. */
export const TOUR_KEY = 'island.quickTourOffered';

function readStored(key: string): unknown {
  try {
    const text = window.localStorage.getItem(key);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null; // blocked or broken: start afresh
  }
}

export function store(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not remembering is fine.
  }
}

/** Never been here before (nor been asked yet): the keeper offers the quick tour. */
export const isFirstVisit = (): boolean =>
  readStored(PLACE_KEY) === null && readStored(TOUR_KEY) === null;

/**
 * Picks the visit up where it was left: your journal on any island, and on the home island
 * where you were and the island's clock (with a word of welcome). Call once, as the visit starts.
 */
export function restoreVisit(game: GameState, isHome: boolean): void {
  recallFish(game, readStored(FISH_KEY));
  recallShore(game, readStored(SHORE_KEY));
  recallMoments(game, readStored(MOMENTS_KEY));
  recallOrchard(game, readStored(ORCHARD_KEY));
  recallFriends(game, readStored(FRIENDS_KEY));
  recallFavours(game, readStored(FAVOURS_KEY));
  recallRooms(game, readStored(ROOMS_KEY));
  if (!isHome) return;
  const calendar = calendarSeason(new Date().getMonth());
  const place = readStored(PLACE_KEY);
  if (!recallPlace(game, place, ISLAND_CONFIG, calendar)) return;
  recallAbsence(game, place, Date.now(), ISLAND_CONFIG);
  welcomeBack(game);
}
