import { useEffect, useRef, type JSX, type KeyboardEvent, type MouseEvent } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import { QUICK_TOUR } from '../core/content/quickTour';
import { SPEAKER_NAMES } from '../core/content/speakers';
import type { GameState } from '../core/game/gameState';
import { declineQuickTour, endQuickTour, skipAhead, startQuickTour } from '../core/game/quickTour';
import { useIslandUiStore } from '../state';
import { DialogFrame } from './DialogFrame';
import { store, TOUR_KEY } from './visitStorage';
import './quickTour.css';

/** Keys the question uses itself (the game reads the window's, and would swallow them). */
const QUESTION_KEYS = new Set(['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'Escape']);

/** The keeper's question on a first visit: two big buttons, the first one ready for Enter or Space. */
function Question({ game }: { readonly game: GameState }): JSX.Element {
  const face = useIslandUiStore((state) => state.quickTourFace);
  const steady = useIslandUiStore((state) => state.reduceMotion);
  const first = useRef<HTMLButtonElement>(null);
  const second = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);

  const answer = (wantsTour: boolean) => (): void => {
    store(TOUR_KEY, true);
    if (wantsTour) startQuickTour(game, ISLAND_CONFIG);
    else declineQuickTour(game, ISLAND_CONFIG);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (!QUESTION_KEYS.has(event.code)) return;
    event.stopPropagation();
    if (event.code === 'ArrowLeft') first.current?.focus();
    if (event.code === 'ArrowRight') second.current?.focus();
    // (Waving the question away is an answer too.)
    if (event.code === 'Escape') answer(false)();
  };

  return (
    <section
      className={`quick-tour-question${steady ? ' is-steady' : ''}`}
      role="dialog"
      aria-label={QUICK_TOUR.offer}
      onKeyDown={onKeyDown}
    >
      {face && <span className="island-dialog-tag">{SPEAKER_NAMES.keeper}</span>}
      {face && <DialogFrame picture={face} />}
      <p>{QUICK_TOUR.offer}</p>
      <div className="quick-tour-choices">
        <button ref={first} type="button" className="is-main" onClick={answer(true)}>
          {QUICK_TOUR.show}
          <small>{QUICK_TOUR.showHint}</small>
        </button>
        <button ref={second} type="button" onClick={answer(false)}>
          {QUICK_TOUR.explore}
          <small>{QUICK_TOUR.exploreHint}</small>
        </button>
      </div>
    </section>
  );
}

/**
 * The quick tour over the game: the question on a first visit, then a small bar on the walk (skip it,
 * or leave). In the studio the portfolio's own panels take over.
 */
export function QuickTour({ game }: { readonly game: GameState }): JSX.Element | null {
  const phase = useIslandUiStore((state) => state.quickTour);
  if (phase === 'asking') return <Question game={game} />;
  if (phase !== 'walking') return null;
  // Let go of focus after a click, or Space would press the button again.
  const press =
    (action: () => void) =>
    (event: MouseEvent<HTMLButtonElement>): void => {
      event.currentTarget.blur();
      action();
    };
  return (
    <div className="quick-tour-bar" role="status">
      <span>{QUICK_TOUR.walking}</span>
      <button type="button" className="is-main" onClick={press(() => skipAhead(game))}>
        {QUICK_TOUR.skipWalk}
      </button>
      <button type="button" onClick={press(() => endQuickTour(game))}>
        {QUICK_TOUR.leave}
      </button>
    </div>
  );
}
