import { useEffect, useState, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import type { NeighbourlyRole } from '../core/content/favours';
import { newFriendNote } from '../core/content/neighbourly';
import { firstName } from '../core/content/speakers';
import type { GameState } from '../core/game/gameState';
import { useIslandUiStore } from '../state';
import './momentNote.css';

/** How often to look for a new friend (ms): often enough to feel immediate, never per frame. */
const CHECK_MS = 250;

interface FriendNoteProps {
  readonly game: GameState;
  /** Everybody's face, as an image URL. */
  readonly faces: Readonly<Record<NeighbourlyRole, string>>;
}

/** A small note at the top when a villager becomes your friend, like a new moment's. */
export function FriendNote({ game, faces }: FriendNoteProps): JSX.Element {
  // (Kept in the page once hidden, so the note fades out instead of vanishing.)
  const [note, setNote] = useState<{
    readonly role: NeighbourlyRole;
    readonly shown: boolean;
  } | null>(null);
  const reduceMotion = useIslandUiStore((state) => state.reduceMotion);

  useEffect(() => {
    let told = game.favours.made.length;
    let hideAt = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const role = game.favours.made[told];
      // (Once they've finished saying so themselves.)
      if (role && !game.dialog) {
        told += 1;
        setNote({ role, shown: true });
        hideAt = now + ISLAND_CONFIG.favours.noteSeconds * 1000;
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
          <img className="moment-note-picture is-face" src={faces[note.role]} alt="" />
          <span>{newFriendNote(firstName(note.role))}</span>
        </>
      )}
    </div>
  );
}
