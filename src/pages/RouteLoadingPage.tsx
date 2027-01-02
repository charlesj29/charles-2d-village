import { useEffect, useMemo, useState, type JSX } from 'react';
import { calendarSeason, type CalendarSeason } from '@/shared/engine/calendar';
import { LoadingCottage } from './LoadingCottage';

/** Small, unhurried things the village is doing while the island loads. */
const MESSAGES = ['Putting the kettle on…', 'Lighting the lanterns…', 'Waking the ducks…'] as const;
/** The doorstep's chore, by season. */
const DOORSTEP: Readonly<Record<CalendarSeason, string>> = {
  spring: 'Sweeping up the blossom…',
  summer: 'Sweeping the doorstep…',
  autumn: 'Raking the leaves…',
  winter: 'Clearing the snow off the step…',
};
/** Slow enough to read and to feel calm; loading is usually done before the first change. */
const MESSAGE_SECONDS = 2.2;

/** The line shown last, for the screen that carries on while the island is being drawn. */
let lastMessageIndex = 0;

interface RouteLoadingPageProps {
  /** Follows the download's own loading screen: the same line stays up, without fading in again. */
  readonly carriesOn?: boolean;
}

/**
 * Full-screen loading screen shown while the world (and Three.js) downloads: the little cottage,
 * dressed for the season the island opens in (the visitor's calendar), with smoke curling from
 * its chimney and a warm window, on a soft sky, and a gentle line about village life underneath.
 * Plain HTML, SVG and CSS, so it shows at once.
 */
export function RouteLoadingPage({ carriesOn = false }: RouteLoadingPageProps): JSX.Element {
  const season = useMemo(() => calendarSeason(new Date().getMonth()), []);
  const messages = useMemo(() => [...MESSAGES, DOORSTEP[season]], [season]);
  const [messageIndex, setMessageIndex] = useState(carriesOn ? lastMessageIndex : 0);
  const [firstIndex] = useState(messageIndex);
  const isSteady = carriesOn && messageIndex === firstIndex;
  useEffect(() => {
    lastMessageIndex = messageIndex;
  }, [messageIndex]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMessageIndex((index) => (index + 1) % messages.length);
    }, MESSAGE_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [messages]);

  return (
    <div className={`loading-screen is-${season}`} role="status" aria-live="polite">
      <LoadingCottage season={season} />
      {/* Re-keyed so each new line fades in. */}
      <p key={messageIndex} className={`loading-screen__message${isSteady ? ' is-steady' : ''}`}>
        {messages[messageIndex]}
      </p>
    </div>
  );
}
