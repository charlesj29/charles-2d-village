import type { JSX } from 'react';
import type { CalendarSeason } from '@/shared/engine/calendar';
import { cottageRuns } from './cottageArt';

/** How many snowflakes, petals or leaves drift past (summer: none). */
const DRIFTERS = 5;

interface LoadingCottageProps {
  readonly season: CalendarSeason;
}

/**
 * The pixel cottage dressed for the season, smoke rising from its chimney (the puffs are CSS), and
 * snowflakes, petals or leaves drifting down past it (CSS too).
 */
export function LoadingCottage({ season }: LoadingCottageProps): JSX.Element {
  return (
    <div className={`loading-cottage is-${season}`} aria-hidden="true">
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="loading-cottage__house">
        {cottageRuns(season, 'loading').map((run) => (
          <rect
            key={`${String(run.x)},${String(run.y)}`}
            x={run.x}
            y={run.y}
            width={run.width}
            height={1}
            fill={run.colour}
            className={run.letter === 'L' ? 'loading-cottage__window' : undefined}
          />
        ))}
      </svg>
      <span className="loading-cottage__puff" />
      <span className="loading-cottage__puff" />
      <span className="loading-cottage__puff" />
      {season !== 'summer' &&
        Array.from({ length: DRIFTERS }, (_, i) => (
          <span key={i} className="loading-cottage__drift" />
        ))}
    </div>
  );
}
