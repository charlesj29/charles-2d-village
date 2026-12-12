import { useEffect, useState, type JSX } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import { comingUpWhen, HAPPENINGS } from '../core/content/comingUp';
import { comingUpNow, type ComingUpNote as Note } from '../core/game/comingUpNow';
import type { GameState } from '../core/game/gameState';
import { headingAngle } from '../core/systems/compass';
import { dayPhase } from '../core/systems/dayNight';
import './comingUpNote.css';

/** How often to look (ms): a few island minutes; it changes a handful of times a day. */
const CHECK_MS = 500;

interface Line {
  readonly note: Note;
  readonly isNight: boolean;
}

function readLine(game: GameState): Line | null {
  const note = comingUpNow(game, ISLAND_CONFIG);
  return note && { note, isNight: dayPhase(game.timeOfDay) === 'night' };
}

const isSame = (a: Line | null, b: Line | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.isNight === b.isNight &&
    a.note.id === b.note.id &&
    a.note.state === b.note.state &&
    a.note.at === b.note.at &&
    a.note.heading === b.note.heading);

/** A small pixel arrow, pointing right as drawn. */
function Arrow({ heading }: { readonly heading: string }): JSX.Element {
  return (
    <svg
      className="coming-up-arrow"
      viewBox="0 0 9 9"
      aria-hidden="true"
      style={{ transform: `rotate(${String(headingAngle(heading))}deg)` }}
    >
      <path d="M0 3h4V0l5 4.5L4 9V6H0z" fill="currentColor" />
    </svg>
  );
}

/**
 * Under the clock: what's on now ("Now Festival on the plaza") or what's next and when ("4:15 PM
 * Campfire on the beach"), with an arrow the way it lies. Samples the game, never per frame.
 */
export function ComingUpNote({ game }: { readonly game: GameState }): JSX.Element | null {
  const [line, setLine] = useState<Line | null>(() => readLine(game));

  useEffect(() => {
    const look = (): void => {
      const next = readLine(game);
      setLine((last) => (isSame(last, next) ? last : next));
    };
    look();
    const timer = window.setInterval(look, CHECK_MS);
    return () => window.clearInterval(timer);
  }, [game]);

  if (!line) return null;
  const { note, isNight } = line;
  const when = comingUpWhen(note);
  const what = HAPPENINGS[note.id];
  const way = note.heading ? `, to the ${note.heading}` : '';
  return (
    <div
      className={`coming-up${isNight ? ' is-night' : ''}${note.state === 'on' ? ' is-on' : ''}`}
      role="note"
      aria-label={`${when}: ${what}${way}`}
    >
      <span className="coming-up-when">{when}</span>
      <span>{what}</span>
      {note.heading && <Arrow heading={note.heading} />}
    </div>
  );
}
