import { useState, type JSX, type ReactNode, type TransitionEvent } from 'react';
import { useIslandUiStore } from '../state';
import './islandUi.css';

interface LoadingCoverProps {
  /** The page's loading screen. */
  readonly children: ReactNode;
}

/**
 * Keeps the loading screen up until the first island is really drawn, then fades it away: building the
 * scene takes a moment, and an empty blue screen showed in between.
 */
export function LoadingCover({ children }: LoadingCoverProps): JSX.Element | null {
  const isIslandShown = useIslandUiStore((state) => state.isIslandShown);
  const [isGone, setGone] = useState(isIslandShown);
  if (isGone) return null;
  const onTransitionEnd = (event: TransitionEvent): void => {
    if (isIslandShown && event.target === event.currentTarget) setGone(true);
  };
  return (
    <div
      className={isIslandShown ? 'island-cover is-lifting' : 'island-cover'}
      onTransitionEnd={onTransitionEnd}
    >
      {children}
    </div>
  );
}
