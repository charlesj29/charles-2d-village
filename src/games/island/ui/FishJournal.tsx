import { useEffect, useMemo, useState, type JSX, type MouseEvent } from 'react';
import { JOURNAL, type FishId } from '../core/content/fish';
import type { NeighbourlyRole } from '../core/content/favours';
import { ISLAND_CONFIG } from '../core/config';
import { FRIENDS_JOURNAL } from '../core/content/neighbourly';
import { MOMENTS_JOURNAL, type MomentId } from '../core/content/moments';
import { SHORE_JOURNAL, type ShoreFindId } from '../core/content/shore';
import { neighbourlyHere } from '../core/game/favourRound';
import type { GameState } from '../core/game/gameState';
import { fishJournal } from '../core/systems/fishJournal';
import { friendsJournal } from '../core/systems/friendsJournal';
import { momentsJournal } from '../core/systems/momentsJournal';
import { shoreJournal } from '../core/systems/shoreJournal';
import { useIslandUiStore } from '../state';
import './fishJournal.css';

/** J opens and closes it (not while another page or panel is open); Esc closes it. */
const JOURNAL_KEY = 'KeyJ';
/** ← and → turn back and on through its pages (no further than the first and the last). */
const PAGE_KEYS: Readonly<Record<string, -1 | 1>> = { ArrowLeft: -1, ArrowRight: 1 };

type Page = 'fish' | 'shore' | 'moments' | 'friends';
const PAGES: readonly { readonly id: Page; readonly label: string }[] = [
  { id: 'fish', label: JOURNAL.tab },
  { id: 'shore', label: SHORE_JOURNAL.tab },
  { id: 'moments', label: MOMENTS_JOURNAL.tab },
  { id: 'friends', label: FRIENDS_JOURNAL.tab },
];

function turnPage(page: Page, by: -1 | 1): Page {
  const at = PAGES.findIndex((tab) => tab.id === page);
  return PAGES[Math.max(0, Math.min(PAGES.length - 1, at + by))]?.id ?? page;
}

/** What a page shows: its heading, the tally, a word when it is still empty, and its lines. */
interface PageContent {
  readonly heading: string;
  readonly tally: string;
  readonly empty: string | null;
  readonly rows: readonly Row[];
}

/** One line of a page: its picture, name (and how many), its line once known, and when or where. */
interface Row {
  readonly id: string;
  readonly count: number;
  readonly title: string;
  readonly line: string | null;
  readonly hint: string;
  readonly picture: string;
  /** A villager's face; a heart beside the name of a friend. */
  readonly isFace?: boolean;
  readonly isFriend?: boolean;
}

function JournalRows({ rows }: { readonly rows: readonly Row[] }): JSX.Element {
  return (
    <ul className="journal-list">
      {rows.map((row) => {
        const known = row.count > 0;
        return (
          <li key={row.id} className={`journal-entry${known ? '' : ' is-unknown'}`}>
            <img
              className={`journal-picture${row.isFace ? ' is-face' : ''}`}
              src={row.picture}
              alt=""
            />
            <div className="journal-text">
              <p className="journal-name">
                {row.title}
                {row.isFriend && <HeartIcon />}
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

/** Beside a friend's name. */
function HeartIcon(): JSX.Element {
  return (
    <svg
      className="journal-heart"
      viewBox="0 0 7 6"
      role="img"
      aria-label="Your friend"
      shapeRendering="crispEdges"
      fill="currentColor"
    >
      <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" />
    </svg>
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
      aria-label="Journal: your catches, your finds on the beach, the moments you've seen and your friends"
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
  readonly momentPictures: Readonly<Record<MomentId, string>>;
  readonly faces: Readonly<Record<NeighbourlyRole, string>>;
}

/**
 * The journal over the game, in four pages: Fish (every kind that bites at the dock, what you've
 * caught and how many, and when to try for the rest), Shore (what you've picked up on the beach),
 * Moments (the special things you've been there to see) and Friends (the villagers, and how well they know you). All kept between visits. Read from the game as it opens (the game waits while it is open, so
 * nothing changes underneath).
 */
export function FishJournalView({
  game,
  pictures,
  shorePictures,
  momentPictures,
  faces,
}: FishJournalViewProps): JSX.Element | null {
  const isOpen = useIslandUiStore((state) => state.isJournalOpen);
  const [page, setPage] = useState<Page>('fish');
  // Read afresh each time it opens.
  const content = useMemo((): Readonly<Record<Page, PageContent>> | null => {
    if (!isOpen) return null;
    const fish = fishJournal(game.fishing.caught);
    const shore = shoreJournal(game.shore.found);
    const moments = momentsJournal(game.moments.seen);
    const { friendAfter } = ISLAND_CONFIG.favours;
    const friends = friendsJournal(game.favours.done, neighbourlyHere(game), friendAfter);
    return {
      fish: {
        heading: JOURNAL.heading,
        tally: fish.tally,
        empty: fish.empty,
        rows: fish.entries.map((entry) => ({
          id: entry.id,
          count: entry.caught,
          title: entry.title,
          line: entry.line,
          hint: entry.when,
          picture: pictures[entry.id],
        })),
      },
      shore: {
        heading: SHORE_JOURNAL.heading,
        tally: shore.tally,
        empty: shore.empty,
        rows: shore.entries.map((entry) => ({
          id: entry.id,
          count: entry.found,
          title: entry.title,
          line: entry.line,
          hint: entry.where,
          picture: shorePictures[entry.id],
        })),
      },
      moments: {
        heading: MOMENTS_JOURNAL.heading,
        tally: moments.tally,
        empty: moments.empty,
        rows: moments.entries.map((entry) => ({
          id: entry.id,
          count: entry.seen,
          title: entry.title,
          line: entry.line,
          hint: entry.hint,
          picture: momentPictures[entry.id],
        })),
      },
      friends: {
        heading: FRIENDS_JOURNAL.heading,
        tally: friends.tally,
        empty: friends.empty,
        rows: friends.entries.map((entry) => ({
          id: entry.id,
          count: entry.favours,
          title: entry.title,
          line: entry.line,
          hint: entry.where,
          picture: faces[entry.id],
          isFace: true,
          isFriend: entry.isFriend,
        })),
      },
    };
  }, [isOpen, game, pictures, shorePictures, momentPictures, faces]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const ui = useIslandUiStore.getState();
      if (event.code === 'Escape' && ui.isJournalOpen) setOpen(false);
      const by = PAGE_KEYS[event.code];
      if (by && ui.isJournalOpen) setPage((page) => turnPage(page, by));
      if (event.code !== JOURNAL_KEY) return;
      if (ui.isJournalOpen) setOpen(false);
      else if (!ui.isResumeOpen && !ui.panel && !ui.isScreenDark) setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!isOpen || !content) return null;
  const shown = content[page];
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
        <h2 className="journal-heading">{shown.heading}</h2>
        <p className="journal-tally">{shown.tally}</p>
        {shown.empty && <p className="journal-empty">{shown.empty}</p>}
        <JournalRows rows={shown.rows} />
        <p className="journal-footer">{JOURNAL.close}</p>
      </div>
    </div>
  );
}
