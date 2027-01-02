import { useEffect, useState } from 'react';
import { ISLAND_CONFIG } from './core/config';
import type { OpenLink } from './core/content/openLinks';
import { useIslandUiStore } from './state';

interface IslandAddress {
  readonly seed: number | undefined;
  readonly open: OpenLink | null;
}

/**
 * The island to show: the address's, a moment late, so the screen can go dark first. Building an island
 * holds everything up, so it can only start once the veil is down; and by going by the address, every way
 * there fades alike (the dice, R, Home, and the browser's back and forward buttons).
 */
export function useShownIsland(seed: number | undefined, open: OpenLink | null): IslandAddress {
  const [shown, setShown] = useState<IslandAddress>({ seed, open });
  const isLeaving = shown.seed !== seed || shown.open !== open;
  useEffect(() => {
    if (!isLeaving) return undefined;
    const { setLeaving } = useIslandUiStore.getState();
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setShown({ seed, open });
    }, ISLAND_CONFIG.doors.fadeSeconds * 1000);
    return () => {
      window.clearTimeout(timer);
      setLeaving(false);
    };
  }, [isLeaving, seed, open]);
  return shown;
}
