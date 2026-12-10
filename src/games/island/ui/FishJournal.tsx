import { useEffect, useMemo, type JSX, type MouseEvent } from 'react';
import { JOURNAL, type FishId } from '../core/content/fish';
import type { GameState } from '../core/game/gameState';
import { fishJournal } from '../core/systems/fishJournal';
import { useIslandUiStore } from '../state';
import './fishJournal.css';

/** J opens and closes it (not while another page or panel is open); Esc closes it. */
const JOURNAL_KEY = 'KeyJ';

function FishIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M5 5h5v1h2v1h1V6h1V5h1v6h-1v-1h-1V9h-1v1h-2v1H5v-1H3V9H2V7h1V6h2zM5 7v1h1V7z"
      />
    </svg>
  );
}

function setOpen(open: boolean): void {
  useIslandUiStore.getState().setJournalOpen(open);
}

/** The top-left button that opens the fish journal. */
export function FishJournalButton(): JSX.Element {
  const open = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur(); // or Space would press it again
    setOpen(true);
  };
  return (
    <button
      type="button"
      className="island-hud-button island-journal-button"
      onClick={open}
      aria-label="Fish journal: what you've caught at the dock"
      title="Fish journal (J)"
    >
      <FishIcon />
    </button>
  );
}

interface FishJournalViewProps {
  readonly game: GameState;
  /** Each catch's picture (painted by the game, as an image URL). */
  readonly pictures: Readonly<Record<FishId, string>>;
}

/**
 * The fish journal over the game: every kind that bites at the dock, what you've caught (kept between visits)
 * and how many, and when to try for the rest. Read from the game as it opens (the game waits
 * while it is open, so nothing changes underneath).
 */
export function FishJournalView({ game, pictures }: FishJournalViewProps): JSX.Element | null {
  const isOpen = useIslandUiStore((state) => state.isJournalOpen);
  // Read afresh each time it opens.
  const journal = useMemo(() => (isOpen ? fishJournal(game.fishing.caught) : null), [isOpen, game]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const ui = useIslandUiStore.getState();
      if (event.code === 'Escape' && ui.isJournalOpen) setOpen(false);
      if (event.code !== JOURNAL_KEY) return;
      if (ui.isJournalOpen) setOpen(false);
      else if (!ui.isResumeOpen && !ui.panel && !ui.isScreenDark) setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!isOpen || !journal) return null;
  const close = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur();
    setOpen(false);
  };

  return (
    <div className="journal" role="dialog" aria-modal="true" aria-label={JOURNAL.heading}>
      <div className="journal-sheet">
        <button type="button" className="journal-close" onClick={close} aria-label="Close">
          ×
        </button>
        <h2 className="journal-heading">{JOURNAL.heading}</h2>
        <p className="journal-tally">{journal.tally}</p>
        {journal.empty && <p className="journal-empty">{journal.empty}</p>}
        <ul className="journal-list">
          {journal.entries.map((entry) => {
            const known = entry.caught > 0;
            return (
              <li key={entry.id} className={`journal-entry${known ? '' : ' is-unknown'}`}>
                <img className="journal-picture" src={pictures[entry.id]} alt="" />
                <div className="journal-text">
                  <p className="journal-name">
                    {entry.title}
                    {known && <span className="journal-count">×{entry.caught}</span>}
                  </p>
                  {entry.line && <p className="journal-line">{entry.line}</p>}
                  <p className="journal-when">{entry.when}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="journal-footer">{JOURNAL.close}</p>
      </div>
    </div>
  );
}
