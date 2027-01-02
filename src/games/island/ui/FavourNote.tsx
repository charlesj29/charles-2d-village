import { useEffect, useState, type JSX, type MouseEvent } from 'react';
import { ISLAND_CONFIG } from '../core/config';
import type { FavourItem, NeighbourlyRole } from '../core/content/favours';
import { favourNote, type FavourNote as Note } from '../core/game/favourNote';
import { walkForFavour, type GameState } from '../core/game/gameState';
import { noteActivity } from '../core/game/idleTour';
import { dayPhase } from '../core/systems/dayNight';
import { HeadingArrow } from './HeadingArrow';
import './comingUpNote.css';

/** How often to look (ms): often enough for the arrow to keep up with a walk, never per frame. */
const CHECK_MS = 300;

interface Line extends Note {
  readonly isNight: boolean;
}

function readLine(game: GameState): Line | null {
  const note = favourNote(game, ISLAND_CONFIG);
  return note && { ...note, isNight: dayPhase(game.timeOfDay) === 'night' };
}

const PARTS = ['what', 'item', 'face', 'who', 'where', 'heading', 'walking', 'isNight'] as const;
const isSame = (a: Line | null, b: Line | null): boolean =>
  a === b || (a !== null && b !== null && PARTS.every((part) => a[part] === b[part]));

interface FavourNoteProps {
  readonly game: GameState;
  /** Each thing's picture, and everybody's face (painted by the game, as image URLs). */
  readonly pictures: Readonly<Record<FavourItem, string>>;
  readonly faces: Readonly<Record<NeighbourlyRole, string>>;
}

/**
 * Under the clock, while you're doing somebody a favour: whose face to look for, what it is and for whom
 * ("Eggs for Hana"), who that is and where they are just now, and an arrow the way there. Pressed, it
 * walks you there (and pressed again, you stop). Samples the game, never per frame.
 */
export function FavourNote({ game, pictures, faces }: FavourNoteProps): JSX.Element | null {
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
  const onPress = (event: MouseEvent<HTMLButtonElement>): void => {
    event.currentTarget.blur(); // or Space (interact) would press it again
    noteActivity(game, ISLAND_CONFIG);
    walkForFavour(game);
    setLine(readLine(game));
  };
  const about = [line.who, line.where].filter((words) => words !== null).join(', ');
  const way = line.heading ? `, to the ${line.heading}` : '';
  const go = line.walking ? 'Stop' : 'Go';
  return (
    <button
      type="button"
      className={`coming-up favour-note${line.isNight ? ' is-night' : ''}${line.walking ? ' is-walking' : ''}`}
      aria-label={`${line.what}. ${about}${way}. ${line.walking ? 'Stop walking' : 'Walk there'}`}
      onClick={onPress}
    >
      <span className="favour-look">
        {line.face && <img className="favour-face" src={faces[line.face]} alt="" />}
        <img className="favour-item" src={pictures[line.item]} alt="" />
      </span>
      <span className="favour-words">
        <span>{line.what}</span>
        {about && <span className="favour-who">{about}</span>}
      </span>
      {line.heading && <HeadingArrow heading={line.heading} />}
      <span className="favour-go">{go}</span>
    </button>
  );
}
