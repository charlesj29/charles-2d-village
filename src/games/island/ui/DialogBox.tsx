import { useState, type CSSProperties, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { textPieces } from '../core/systems/dialogText';
import { useIslandUiStore, type DialogView } from '../state';
import { DialogFrame } from './DialogFrame';
import { DialogWords } from './DialogWords';
import './dialogBox.css';

/** The whole message in plain words, for screen readers (they shouldn't hear it letter by letter). */
const spoken = (message: string): string =>
  textPieces(message)
    .map((piece) => (piece.kind === 'text' ? piece.text : piece.heading))
    .join('');

/** Dots for a message of several pages, and the small arrow once a page is all out. */
function More({
  view,
  isWhole,
}: {
  readonly view: DialogView;
  readonly isWhole: boolean;
}): JSX.Element {
  return (
    <span className="island-dialog-more" aria-hidden="true">
      {view.pages > 1 &&
        Array.from({ length: view.pages }, (_, page) => (
          <span key={page} className={`island-dialog-dot${page === view.page ? ' is-here' : ''}`} />
        ))}
      <span className={`island-dialog-arrow${isWhole ? '' : ' is-to-come'}`} />
    </span>
  );
}

/**
 * The message box along the bottom (no reply choices): a villager's face and name beside their words,
 * the thing you've just found, a signpost's wooden board, or plain words. Space (or a tap) shows the
 * rest of the page, then turns it. It pops up as a message opens, not for each page; with reduced
 * motion nothing moves. Its text is as big as the Accessibility panel says.
 */
export function DialogBox({ game }: { readonly game: GameState }): JSX.Element | null {
  const view = useIslandUiStore((state) => state.dialog);
  const isDark = useIslandUiStore((state) => state.isScreenDark);
  const textSize = useIslandUiStore((state) => state.textSize);
  const steady = useIslandUiStore((state) => state.reduceMotion);
  // The page that is all out (each page is a view of its own).
  const [wholeView, setWholeView] = useState<DialogView | null>(null);
  // (Nothing shines in the dark between two places: the message waits for the light.)
  if (view === null || isDark) return null;
  const isWhole = wholeView === view;
  const scale = { '--island-text-scale': ISLAND_CONFIG.accessibility.textScale[textSize] };
  const look = `is-${view.look}${isWhole ? '' : ' is-appearing'}${steady ? ' is-steady' : ''}`;
  return (
    <div
      className={`island-dialog ${look}`}
      style={scale as CSSProperties}
      role="dialog"
      aria-label={view.tag ?? undefined}
      aria-live="polite"
    >
      {view.tag && <span className="island-dialog-tag">{view.tag}</span>}
      {view.picture && <DialogFrame picture={view.picture} isItem={view.look === 'item'} />}
      <DialogWords
        key={view.id}
        game={game}
        message={view.message}
        onWhole={() => setWholeView(view)}
      />
      <span className="island-dialog-spoken">{spoken(view.message)}</span>
      <More view={view} isWhole={isWhole} />
    </div>
  );
}
