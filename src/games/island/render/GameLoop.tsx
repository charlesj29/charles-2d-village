import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import {
  advanceGame,
  closePortfolioPanel,
  setHeldTime,
  setOverlayOpen,
  type GameState,
} from '../core/game/gameState';
import { STUDIO_MAP } from '../core/game/mapTravel';
import { MIDNIGHT, NOON } from '../core/systems/dayNight';
import { useIslandUiStore, type CalmMode } from '../state';

/** Runs before the camera and sprites each frame (lowest priority first). */
const LOOP_PRIORITY = -2;

interface GameLoopProps {
  readonly state: GameState;
}

/** Drives the fixed-step simulation from the render loop; renders nothing itself. */
export function GameLoop({ state }: GameLoopProps): null {
  const reportedWalking = useRef(false);
  const shownMessage = useRef<string | null>(null);
  const shownMap = useRef(state.mapId);
  const shownDark = useRef(false);
  const shownPanel = useRef(false);
  const shownOverlay = useRef(false);
  const shownCalm = useRef<CalmMode>(null);
  const shownHeld = useRef<number | null>(null);
  useFrame((_, deltaSeconds) => {
    advanceGame(state, deltaSeconds, ISLAND_CONFIG);
    // Tell the UI once (not every frame) that the player has started walking.
    if (!reportedWalking.current && state.player.moving) {
      reportedWalking.current = true;
      useIslandUiStore.getState().markStartedWalking();
    }
    // Mirror the open message into the UI store only when it changes.
    const message = state.dialog ? (state.dialog.pages[state.dialog.page] ?? null) : null;
    if (message !== shownMessage.current) {
      shownMessage.current = message;
      useIslandUiStore.getState().setDialogMessage(message);
    }
    // The portfolio panel: the game opens it, the UI closes it.
    const ui = useIslandUiStore.getState();
    if (state.panel && !shownPanel.current) {
      shownPanel.current = true;
      ui.openPanel(state.panel);
    } else if (shownPanel.current && ui.panel === null) {
      shownPanel.current = false;
      closePortfolioPanel(state);
    }
    // A page over the game (the Résumé, the fish journal, a postcard): the game waits while it's open.
    const overlay = ui.isResumeOpen || ui.isJournalOpen || ui.postcardShot !== null;
    if (overlay !== shownOverlay.current) {
      shownOverlay.current = overlay;
      setOverlayOpen(state, overlay);
    }
    // Door transitions: darken while fading out; swap the map (React rebuilds the scene).
    // (Asleep: dark from falling asleep until the morning comes.)
    const dark =
      state.transition?.phase === 'out' || (state.sleep !== null && state.sleep.phase !== 'in');
    if (dark !== shownDark.current) {
      shownDark.current = dark;
      useIslandUiStore.getState().setScreenDark(dark);
    }
    // The day/night button holding day or night: the village keeps that time too.
    const held = ui.dayNightMode === 'day' ? NOON : ui.dayNightMode === 'night' ? MIDNIGHT : null;
    if (held !== shownHeld.current) {
      shownHeld.current = held;
      setHeldTime(state, held);
    }
    // The quick tour: its question, and its bar on the way.
    const phase = state.quickTour?.phase ?? null;
    if (phase !== ui.quickTour) ui.setQuickTour(phase);
    // Quiet moments: the HUD fades and the music softens (UI and audio react).
    const calm: CalmMode = state.tour ? 'touring' : state.player.sitting ? 'resting' : null;
    if (calm !== shownCalm.current) {
      shownCalm.current = calm;
      ui.setCalmMode(calm);
    }
    if (state.mapId !== shownMap.current) {
      shownMap.current = state.mapId;
      ui.setMap(state.mapId);
      if (state.mapId === STUDIO_MAP && !ui.hasVisitedStudio) ui.setVisitedStudio(true);
    }
  }, LOOP_PRIORITY);
  return null;
}
