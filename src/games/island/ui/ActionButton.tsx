import { useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import { pressKey, releaseKey } from '@/shared/engine/input';
import { ISLAND_CONFIG } from '../core/config';
import { noteActivity } from '../core/game/idleTour';
import type { GameState } from '../core/game/gameState';
import { ISLAND_KEY_BINDINGS, TOUCH_KEYS } from '../core/systems/controls';
import { actionLabel } from './actionLabel';

/** How often the button checks what's in reach (ms): quick enough to feel instant. */
const LABEL_REFRESH_MS = 100;
/**
 * Once nothing is in reach any more the button fades for this long (ms), and a press still lands on it
 * and does nothing: a tap a moment too late went through to the island and sent the player walking.
 */
const LATE_PRESS_MS = 600;

interface Shown {
  readonly label: string;
  /** When there was last something in reach; null while there is. */
  readonly goneAt: number | null;
}

function shownNext(shown: Shown | null, label: string | null, now: number): Shown | null {
  if (label !== null) {
    return shown?.label === label && shown.goneAt === null ? shown : { label, goneAt: null };
  }
  if (!shown) return null;
  if (shown.goneAt === null) return { ...shown, goneAt: now };
  return now - shown.goneAt > LATE_PRESS_MS ? null : shown;
}

/**
 * The interact button (phones): a round button with just the word
 * inside (Talk, Read, Look, Sit, Stand). It only shows when something is in
 * reach (or you're sitting); messages continue with a tap on the screen.
 */
export function ActionButton({
  game,
  hidden,
}: {
  readonly game: GameState;
  readonly hidden: boolean;
}): JSX.Element {
  const [shown, setShown] = useState<Shown | null>(() => shownNext(null, actionLabel(game), 0));
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      // While a message is open, tapping the screen turns its pages instead.
      const label = game.dialog ? null : actionLabel(game);
      setShown((before) => shownNext(before, label, performance.now()));
    }, LABEL_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [game]);

  // A finger acts as it comes down, also while the other thumb holds the joystick (a second finger
  // makes no click). Its click is called off: it would land on the workspace panel the press has
  // just opened, and close it again.
  useEffect(() => {
    const button = buttonRef.current;
    const callOffClick = (event: TouchEvent): void => {
      if (event.cancelable) event.preventDefault();
    };
    button?.addEventListener('touchend', callOffClick, { passive: false });
    return () => button?.removeEventListener('touchend', callOffClick);
  }, []);

  const act = (): void => {
    if (noteActivity(game, ISLAND_CONFIG)) return;
    if (game.dialog || actionLabel(game) === null) return;
    // A press, like tapping Space: the next game step picks it up.
    pressKey(game.input, ISLAND_KEY_BINDINGS, TOUCH_KEYS.interact);
    releaseKey(game.input, ISLAND_KEY_BINDINGS, TOUCH_KEYS.interact);
  };
  const onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') act();
  };

  const isThere = !hidden && shown !== null;
  const isFading = isThere && shown.goneAt !== null;
  const look = isFading ? ' is-fading' : isThere ? '' : ' is-hidden';
  return (
    <button
      ref={buttonRef}
      type="button"
      className={`island-action${look}`}
      onPointerDown={onPointerDown}
      // (A mouse, a keyboard or a screen reader.)
      onClick={(event) => {
        event.currentTarget.blur();
        act();
      }}
      aria-hidden={!isThere || isFading}
      tabIndex={isThere && !isFading ? 0 : -1}
    >
      {shown?.label ?? ''}
    </button>
  );
}
