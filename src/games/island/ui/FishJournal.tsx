import { useEffect, useMemo, useState, type JSX, type MouseEvent } from 'react';
import { JOURNAL, type FishId } from '../core/content/fish';
import { SHORE_JOURNAL, type ShoreFindId } from '../core/content/shore';
import type { GameState } from '../core/game/gameState';
import { fishJournal } from '../core/systems/fishJournal';
import { shoreJournal } from '../core/systems/shoreJournal';
import { useIslandUiStore } from '../state';
import './fishJournal.css';

/** J opens and closes it (not while another page or panel is open); Esc closes it. */
const JOURNAL_KEY = 'KeyJ';
/** ← and → turn between its pages. */
const PAGE_KEYS: Readonly<Record<string, Page>> = { ArrowLeft: 'fish', ArrowRight: 'shore' };

type Page = 'fish' | 'shore';
const PAGES: readonly { readonly id: Page; readonly label: string }[] = [
  { id: 'fish', label: JOURNAL.tab },
  { id: 'shore', label: SHORE_JOURNAL.tab },
];

/** One line of a page: its picture, name (and how many), its line once known, and when or where. */
interface Row {
  readonly id: string;
  readonly count: number;
  readonly title: string;
  readonly line: string | null;
  readonly hint: string;
  readonly picture: string;
}

function JournalRows({ rows }: { readonly rows: readonly Row[] }): JSX.Element {
  return (
    <ul className="journal-list">
      {rows.map((row) => {
        const known = row.count > 0;
        return (
          <li key={row.id} className={`journal-entry${known ? '' : ' is-unknown'}`}>
            <img className="journal-picture" src={row.picture} alt="" />
            <div className="journal-text">
              <p className="journal-name">
                {row.title}
                {known && <span className="journal-count">×{row.count}</span>}
              </p>
              {row.line && <p className="journal-line">{row.line}</p>}
              <p className="journal-when">{row.hint}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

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

/** The top-left button that opens the journal. */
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
      aria-label="Journal: your catches at the dock and your finds on the beach"
      title="Journal (J)"
    >
      <FishIcon />
    </button>
  );
}

interface FishJournalViewProps {
  readonly game: GameState;
  /** Each catch's and each find's picture (painted by the game, as an image URL). */
  readonly pictures: Readonly<Record<FishId, string>>;
  readonly shorePictures: Readonly<Record<ShoreFindId, string>>;
}

/**
 * The journal over the game, in two pages: Fish (every kind that bites at the dock, what you've
 * caught and how many, and when to try for the rest) and Shore (what you've picked up on the beach).
 * Both kept between visits. Read from the game as it opens (the game waits while it is open, so
 * nothing changes underneath).
 */
export function FishJournalView({
  game,
  pictures,
  shorePictures,
}: FishJournalViewProps): JSX.Element | null {
  const isOpen = useIslandUiStore((state) => state.isJournalOpen);
  const [page, setPage] = useState<Page>('fish');
  // Read afresh each time it opens.
  const journal = useMemo(() => (isOpen ? fishJournal(game.fishing.caught) : null), [isOpen, game]);
  const shore = useMemo(() => (isOpen ? shoreJournal(game.shore.found) : null), [isOpen, game]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const ui = useIslandUiStore.getState();
      if (event.code === 'Escape' && ui.isJournalOpen) setOpen(false);
      const turnTo = PAGE_KEYS[event.code];
      if (turnTo && ui.isJournalOpen) setPage(turnTo);
      if (event.code !== JOURNAL_KEY) return;
      if (ui.isJournalOpen) setOpen(false);
      else if (!ui.isResumeOpen && !ui.panel && !ui.isScreenDark) setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!isOpen || !journal || !shore) return null;
  const close = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur();
    setOpen(false);
  };

  return (
    <div className="journal" role="dialog" aria-modal="true" aria-label={JOURNAL.title}>
      <div className="journal-sheet">
        <button type="button" className="journal-close" onClick={close} aria-label="Close">
          ×
        </button>
        <div className="journal-tabs" role="tablist" aria-label={JOURNAL.title}>
          {PAGES.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={page === tab.id}
              className={`journal-tab${page === tab.id ? ' is-current' : ''}`}
              onClick={() => setPage(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {page === 'fish' ? (
          <>
            <h2 className="journal-heading">{JOURNAL.heading}</h2>
            <p className="journal-tally">{journal.tally}</p>
            {journal.empty && <p className="journal-empty">{journal.empty}</p>}
            <JournalRows
              rows={journal.entries.map((entry) => ({
                id: entry.id,
                count: entry.caught,
                title: entry.title,
                line: entry.line,
                hint: entry.when,
                picture: pictures[entry.id],
              }))}
            />
          </>
        ) : (
          <>
            <h2 className="journal-heading">{SHORE_JOURNAL.heading}</h2>
            <p className="journal-tally">{shore.tally}</p>
            {shore.empty && <p className="journal-empty">{shore.empty}</p>}
            <JournalRows
              rows={shore.entries.map((entry) => ({
                id: entry.id,
                count: entry.found,
                title: entry.title,
                line: entry.line,
                hint: entry.where,
                picture: shorePictures[entry.id],
              }))}
            />
          </>
        )}
        <p className="journal-footer">{JOURNAL.close}</p>
      </div>
    </div>
  );
}
