import { useEffect, useMemo, type JSX } from 'react';
import { closeResume, ResumePages } from '@/games/island/portfolio';
import { calendarSeason } from '@/shared/engine/calendar';
import { LoadingCottage } from './LoadingCottage';

interface BackupPageProps {
  readonly title: string;
  readonly explanation: string;
  /** Offer to load the page again (no use if the browser can't draw the island anyway). */
  readonly canRetry?: boolean;
}

/** When there is no island to walk around on: the whole portfolio as a plain page. */
function BackupPage({ title, explanation, canRetry = false }: BackupPageProps): JSX.Element {
  const season = useMemo(() => calendarSeason(new Date().getMonth()), []);
  useEffect(closeResume, []); // (a link may have opened it: it would hide its own twin)
  return (
    <main className={`loading-screen backup-page is-${season}`}>
      <LoadingCottage season={season} />
      <div className="backup-page__note">
        <h1>{title}</h1>
        <p>{explanation}</p>
        {canRetry && (
          <button
            type="button"
            className="portfolio-link"
            onClick={() => {
              window.location.reload();
            }}
          >
            Try the island again
          </button>
        )}
      </div>
      <div className="resume-sheet">
        <ResumePages />
      </div>
    </main>
  );
}

/** The browser can't draw the island (no WebGL). */
export function NoGraphicsPage(): JSX.Element {
  return (
    <BackupPage
      title="The whole portfolio, without the island"
      explanation="The island needs 3D graphics, which this browser can’t show right now. To walk around it, try a phone or another computer."
    />
  );
}

/** Something went wrong on the way to the island (the router has logged what). */
export function RouteErrorPage(): JSX.Element {
  return (
    <BackupPage
      title="The island didn’t load"
      explanation="Something went wrong on the way. Here is the whole portfolio meanwhile."
      canRetry
    />
  );
}
