import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { ISLAND_CONFIG } from '../core/config';
import {
  advanceGame,
  closePortfolioPanel,
  setHeldTime,
  setLettersPerSecond,
  setOverlayOpen,
  type GameState,
} from '../core/game/gameState';
import { STUDIO_MAP, waitInTheDark } from '../core/game/mapTravel';
import type { World } from '../core/world/world';
import { MIDNIGHT, NOON } from '../core/systems/dayNight';
import type { Dialog } from '../core/systems/interaction';
import { useIslandUiStore, type CalmMode } from '../state';
import { createDialogPictures, dialogView } from './dialogView';
import { isPlaceDrawn, isScreenDarkNow } from './screenDark';

/** Runs before the camera and sprites each frame (lowest priority first). */
const LOOP_PRIORITY = -2;

interface GameLoopProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  /** The game the page is on by now: another one than `state` while the canvas catches up. */
  readonly newestGameRef: RefObject<GameState>;
  /** The place that is really on the screen (`SceneShown`): a new one takes a moment to build. */
  readonly sceneShownRef: RefObject<World | null>;
}

/** Drives the fixed-step simulation from the render loop; renders nothing itself. */
export function GameLoop({ state, atlas, newestGameRef, sceneShownRef }: GameLoopProps): null {
  const reportedWalking = useRef(false);
  const pictures = useMemo(() => createDialogPictures(atlas), [atlas]);
  const shownDialog = useRef<{ dialog: Dialog | null; page: number; count: number }>({
    dialog: null,
    page: 0,
    count: 0,
  });
  const shownMap = useRef(state.mapId);
  // (A direct link's page is up before the first frame.)
  const shownPanel = useRef(state.panel !== null);
  const shownOverlay = useRef(false);
  const shownCalm = useRef<CalmMode>(null);
  const shownHeld = useRef<number | null>(null);
  useFrame((_, deltaSeconds) => {
    const { lettersPerSecond } = ISLAND_CONFIG.messages;
    const atOnce = useIslandUiStore.getState().reduceMotion || lettersPerSecond <= 0;
    setLettersPerSecond(state, atOnce ? null : lettersPerSecond);
    if (sceneShownRef.current !== state.world) waitInTheDark(state);
    advanceGame(state, deltaSeconds, ISLAND_CONFIG);
    // Tell the UI once (not every frame) that the player has started walking.
    if (!reportedWalking.current && state.player.moving) {
      reportedWalking.current = true;
      useIslandUiStore.getState().markStartedWalking();
    }
    // Mirror the open message into the UI store only when it changes.
    const shown = shownDialog.current;
    const page = state.dialog?.page ?? 0;
    if (state.dialog !== shown.dialog || page !== shown.page) {
      shownDialog.current = { dialog: state.dialog, page, count: shown.count + 1 };
      useIslandUiStore.getState().setDialog(dialogView(state, pictures, shown.count));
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
    // The veil between two places, and the loading screen before the first (see `screenDark`).
    const onScreen = {
      isLeaving: ui.isLeaving,
      isNewestGame: newestGameRef.current === state,
      shownWorld: sceneShownRef.current,
    };
    const dark = isScreenDarkNow(state, onScreen);
    if (dark !== ui.isScreenDark) ui.setScreenDark(dark);
    if (!ui.isIslandShown && isPlaceDrawn(state, onScreen)) ui.setIslandShown();
    // The day/night button holding day or night: the village keeps that time too.
    const held = ui.dayNightMode === 'day' ? NOON : ui.dayNightMode === 'night' ? MIDNIGHT : null;
    if (held !== shownHeld.current) {
      shownHeld.current = held;
      setHeldTime(state, held);
    }
    // The quick tour: its question, and its bar on the way.
    const phase = state.quickTour?.phase ?? null;
    if (phase !== ui.quickTour) {
      const guide = state.quickTour?.guide;
      ui.setQuickTour(phase, guide ? pictures.face(state, guide) : null);
    }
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
