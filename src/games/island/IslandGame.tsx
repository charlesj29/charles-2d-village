import { useLayoutEffect, useMemo, type JSX, type ReactNode } from 'react';
import { createRandomSeed } from '@/shared/engine/random';
import { CHILL_TUNE } from './assets/chillTune';
import { DAWN_TUNE } from './assets/dawnTune';
import { FESTIVE_TUNE } from './assets/festiveTune';
import { NIGHT_TUNE } from './assets/nightTune';
import { ISLAND_CONFIG } from './core/config';
import type { OpenLink } from './core/content/openLinks';
import { createGameState } from './core/game/gameState';
import { offerQuickTour, startQuickTour } from './core/game/quickTour';
import { isNewYear } from '@/shared/engine/calendar';
import { calendarSeason } from './core/systems/seasons';
import { linkStart } from './linkStart';
import { loadWorld } from './loadWorld';
import { GameCanvas } from './render/GameCanvas';
import { fishPictures } from './render/fishPictures';
import { favourPictures, villagerFaces } from './render/favourPictures';
import { momentPictures } from './render/momentPictures';
import { shorePictures } from './render/shorePictures';
import { useIslandUiStore } from './state';
import { ControlsHint } from './ui/ControlsHint';
import { AmbientSound } from './ui/AmbientSound';
import { AccessibilityMenu } from './ui/AccessibilityMenu';
import { PostcardButton, PostcardView } from './ui/Postcard';
import { DayNightToggle } from './ui/DayNightToggle';
import { DebugOverlay } from './ui/DebugOverlay';
import { GameClock } from './ui/GameClock';
import { ComingUpNote } from './ui/ComingUpNote';
import { DevSeedBadge } from './ui/DevSeedBadge';
import { DialogBox } from './ui/DialogBox';
import { IslandSwitcher } from './ui/IslandSwitcher';
import { MusicToggle } from './ui/MusicToggle';
import { QuickTour } from './ui/QuickTour';
import { ResumeButton } from './ui/ResumeView';
import { FavourNote } from './ui/FavourNote';
import { FriendNote } from './ui/FriendNote';
import { FishJournalButton, FishJournalView } from './ui/FishJournal';
import { MomentNote } from './ui/MomentNote';
import { LoadingCover } from './ui/LoadingCover';
import { ScreenFade } from './ui/ScreenFade';
import { SkyView } from './ui/SkyView';
import { StudioVisitMemory } from './ui/StudioVisitMemory';
import { VisitMemory } from './ui/VisitMemory';
import { isFirstVisit, restoreVisit } from './ui/visitStorage';
import { WorldErrorPanel } from './ui/WorldErrorPanel';
import { ZoomButtons } from './ui/ZoomButtons';
import { HudMenu } from './ui/HudMenu';
import { TouchControls } from './ui/TouchControls';
import { isTouchFirst } from './device';
import { useShownIsland } from './useShownIsland';

export interface IslandGameProps {
  /** A generated island for this seed; undefined = the baked home island. */
  readonly seed?: number;
  /** What the link asked to open at once: a part of the portfolio, the Résumé or the quick tour. */
  readonly open?: OpenLink | null;
  /** The page's loading screen: it stays up until the first island is drawn. */
  readonly loadingScreen?: ReactNode;
  /** Asked for another island (dice button or R); the page picks a seed. */
  readonly onNewIsland: () => void;
  /** Asked to go back to the home island. */
  readonly onHome: () => void;
}

/** Loads the world, creates the simulation, and composes the render layer (canvas) and UI overlays. */
export function IslandGame({
  seed: addressSeed,
  open: addressOpen = null,
  loadingScreen = null,
  onNewIsland,
  onHome,
}: IslandGameProps): JSX.Element {
  const { seed, open } = useShownIsland(addressSeed, addressOpen);
  // Loading is synchronous and fast (parse a few ms, generating a seed ~40 ms).
  const result = useMemo(() => loadWorld(seed), [seed]);
  // The simulation lives in a plain mutable object, created once per world and
  // shared by the canvas (which drives it) and the overlays (which read it).
  // Resting on a bench or touring: the buttons fade or hide.
  const calmMode = useIslandUiStore((state) => state.calmMode);
  const calmClass = calmMode ? ` is-${calmMode}` : '';
  const showTouchControls = isTouchFirst() && ISLAND_CONFIG.touch.controls;
  const game = useMemo(() => {
    if (!result.ok) return null;
    const state = createGameState(result.world, ISLAND_CONFIG, createRandomSeed());
    // The visit starts in the season of the visitor's calendar (core never reads the clock).
    const today = new Date();
    if (ISLAND_CONFIG.seasons.followCalendar) {
      state.seasonStart = calendarSeason(today.getMonth());
    }
    // New Year's Eve and Day: the evenings round the well go down to the lake for fireworks.
    state.newYear = isNewYear(today.getMonth(), today.getDate());
    // Back again: your journal, and on the home island where you were (see VisitMemory).
    restoreVisit(state, seed === undefined);
    if (open === 'tour') startQuickTour(state, ISLAND_CONFIG);
    else if (open) {
      // (Straight to what the link is for: no word of welcome in the way.)
      state.dialog = null;
      state.panel = linkStart(open, useIslandUiStore.getState()).panel;
    } else if (isFirstVisit()) offerQuickTour(state, ISLAND_CONFIG);
    return state;
  }, [result, seed, open]);

  // The catches', finds' and moments' pictures for the journal (painted once).
  const pictures = useMemo(() => fishPictures(), []);
  const findPictures = useMemo(() => shorePictures(), []);
  const seenPictures = useMemo(() => momentPictures(), []);
  const favourItems = useMemo(() => favourPictures(), []);
  const faces = useMemo(() => villagerFaces(game), [game]);

  // A new island starts outdoors with no message, in the dark, and fades in.
  useLayoutEffect(() => {
    const ui = useIslandUiStore.getState();
    ui.setMap(game?.mapId ?? 'island');
    ui.setDialog(null);
    // (A link's page may be open since before the island was there: it stays as it is.)
    if (!game?.panel) ui.closePanel();
    else if (ui.panel === null) ui.openPanel(game.panel);
    ui.setResumeOpen(linkStart(open, ui).resume);
    ui.setQuickTour(null);
    ui.setJournalOpen(false);
    // (Dark until the new island is drawn, when `GameLoop` lifts it: see `SceneShown`.)
    ui.setScreenDark(game !== null && ui.isIslandShown);
    ui.setCalmMode(null);
  }, [game, open]);

  const switcher = (
    <IslandSwitcher
      key={seed ?? 'home'}
      isHome={seed === undefined}
      onNewIsland={onNewIsland}
      onHome={onHome}
    />
  );
  if (!result.ok || !game) {
    return (
      <>
        <WorldErrorPanel
          title={result.ok ? 'The game could not start' : result.title}
          details={result.ok ? [] : result.details}
        />
        <div className="island-hud-stack">{switcher}</div>
      </>
    );
  }
  return (
    <>
      <GameCanvas game={game} faces={faces} favourPictures={favourItems} />
      {/* Right over the island, under the buttons. */}
      <SkyView game={game} />
      {/* Top right: the clock, what's coming up, and the F3 readout under them. */}
      <div className={`island-top-right${calmClass}`}>
        {ISLAND_CONFIG.debug.showClock && <GameClock game={game} />}
        {ISLAND_CONFIG.comingUp.enabled && <ComingUpNote game={game} />}
        <FavourNote game={game} pictures={favourItems} faces={faces} />
        <DebugOverlay game={game} />
      </div>
      <AmbientSound game={game} />
      <ScreenFade />
      <StudioVisitMemory />
      <VisitMemory game={game} isHome={seed === undefined} />
      <DialogBox game={game} />
      <QuickTour game={game} />
      <MomentNote game={game} pictures={seenPictures} />
      <FriendNote game={game} faces={faces} />
      {/* Phones get the D-pad and interact button; otherwise the controls list. */}
      {showTouchControls ? (
        <TouchControls game={game} />
      ) : (
        <div className={`island-bottom-right${calmClass}`}>
          <ControlsHint />
        </div>
      )}
      {/* The top-left buttons, in one column (folded into a gear on phones). */}
      <div className={`island-hud-stack${calmClass}`}>
        <HudMenu>
          <DayNightToggle />
          <MusicToggle
            song={CHILL_TUNE}
            festive={FESTIVE_TUNE}
            dawn={DAWN_TUNE}
            night={NIGHT_TUNE}
            game={game}
          />
          <AccessibilityMenu />
          <ResumeButton />
          <FishJournalButton />
          <PostcardButton />
          {switcher}
          <ZoomButtons />
        </HudMenu>
        {import.meta.env.DEV && seed !== undefined && <DevSeedBadge seed={seed} />}
      </div>
      <FishJournalView
        game={game}
        pictures={pictures}
        shorePictures={findPictures}
        momentPictures={seenPictures}
        faces={faces}
      />
      <PostcardView game={game} seed={seed} />
      <LoadingCover>{loadingScreen}</LoadingCover>
    </>
  );
}
