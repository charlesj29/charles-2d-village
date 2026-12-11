import { useEffect, useState, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import { newMomentNote, type MomentId } from '../core/content/moments';
import type { GameState } from '../core/game/gameState';
import { useIslandUiStore } from '../state';
import './momentNote.css';

/** How often to look for a new moment (ms): often enough to feel immediate, never per frame. */
const CHECK_MS = 250;

interface MomentNoteProps {
  readonly game: GameState;
  /** Each moment's picture (painted by the game, as an image URL). */
  readonly pictures: Readonly<Record<MomentId, string>>;
}

/**
 * A small note at the top as a new moment goes into the journal ("New in your journal: Fireflies"),
 * for a few seconds. Only moments seen for the first time; the journal's own count does the rest.
 */
export function MomentNote({ game, pictures }: MomentNoteProps): JSX.Element {
  // (Kept in the page once hidden, so the note fades out instead of vanishing.)
  const [note, setNote] = useState<{ readonly id: MomentId; readonly shown: boolean } | null>(null);
  const reduceMotion = useIslandUiStore((state) => state.reduceMotion);

  useEffect(() => {
    // (Counted from now: what was already seen on earlier visits is no news.)
    let notes = game.moments.notes;
    let hideAt = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const { moments } = game;
      if (moments.notes !== notes && moments.latest) {
        notes = moments.notes;
        setNote({ id: moments.latest, shown: true });
        hideAt = now + ISLAND_CONFIG.moments.noteSeconds * 1000;
      } else if (hideAt > 0 && now >= hideAt) {
        hideAt = 0;
        setNote((last) => last && { ...last, shown: false });
      }
    }, CHECK_MS);
    return () => window.clearInterval(timer);
  }, [game]);

  return (
    <div
      className={`moment-note${note?.shown ? ' is-shown' : ''}${reduceMotion ? ' is-calm' : ''}`}
      role="status"
      aria-live="polite"
    >
      {note && (
        <>
          <img className="moment-note-picture" src={pictures[note.id]} alt="" />
          <span>{newMomentNote(note.id)}</span>
        </>
      )}
    </div>
  );
}
