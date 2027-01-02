import { useEffect } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import {
  rememberFavours,
  rememberFish,
  rememberFriends,
  rememberMoments,
  rememberOrchard,
  rememberPlace,
  rememberRooms,
  rememberShore,
} from '../core/game/visitMemory';
import { calendarSeason } from '../core/systems/seasons';
import {
  FAVOURS_KEY,
  FISH_KEY,
  FRIENDS_KEY,
  MOMENTS_KEY,
  ORCHARD_KEY,
  PLACE_KEY,
  ROOMS_KEY,
  SHORE_KEY,
  store,
} from './visitStorage';
interface VisitMemoryProps {
  readonly game: GameState;
  /** The home island (where the place is remembered; generated islands only keep the journal). */
  readonly isHome: boolean;
}

/** Keeps the visit in the browser: every few seconds, and as the page is hidden or closed. */
export function VisitMemory({ game, isHome }: VisitMemoryProps): null {
  useEffect(() => {
    const save = (): void => {
      store(FISH_KEY, rememberFish(game));
      store(SHORE_KEY, rememberShore(game));
      store(MOMENTS_KEY, rememberMoments(game));
      store(ORCHARD_KEY, rememberOrchard(game));
      store(FRIENDS_KEY, rememberFriends(game));
      store(FAVOURS_KEY, rememberFavours(game));
      store(ROOMS_KEY, rememberRooms(game));
      if (!isHome) return;
      const place = rememberPlace(
        game,
        ISLAND_CONFIG,
        calendarSeason(new Date().getMonth()),
        Date.now(),
      );
      if (place) store(PLACE_KEY, place);
    };
    const onHidden = (): void => {
      if (document.visibilityState === 'hidden') save();
    };
    const timer = window.setInterval(save, ISLAND_CONFIG.memory.saveEverySeconds * 1000);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      save();
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [game, isHome]);
  return null;
}
