import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';

interface OnScreen {
  /** Off to another island (the dice, R, Home, the browser's back button). */
  readonly isLeaving: boolean;
  /** The canvas runs the game the page is on (it takes a moment to follow to a new one). */
  readonly isNewestGame: boolean;
  /** The place that has really been drawn (`SceneShown`), null before the very first. */
  readonly shownWorld: World | null;
}

/** The place the game is in is the one on the screen. */
export function isPlaceDrawn(
  state: Pick<GameState, 'world'>,
  { isNewestGame, shownWorld }: Omit<OnScreen, 'isLeaving'>,
): boolean {
  return isNewestGame && shownWorld === state.world;
}

/**
 * Whether the screen is dark now: while fading out (a door, or off to another island), until the next
 * place is drawn (whatever brought you there: lifted before, the veil showed the place you had just
 * left), and asleep, until the morning comes. Before the very first place the loading screen covers it
 * all instead.
 */
export function isScreenDarkNow(
  state: Pick<GameState, 'world' | 'transition' | 'sleep'>,
  onScreen: OnScreen,
): boolean {
  return (
    onScreen.isLeaving ||
    state.transition?.phase === 'out' ||
    (onScreen.shownWorld !== null && !isPlaceDrawn(state, onScreen)) ||
    (state.sleep !== null && state.sleep.phase !== 'in')
  );
}
