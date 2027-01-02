import { useCallback, type JSX } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { IslandGame, parseOpenLink } from '@/games/island';
import { createRandomSeed, parseSeed } from '@/shared/engine/random';
import { RouteLoadingPage } from './RouteLoadingPage';

/**
 * The landing page: visitors arrive straight in the island, full screen, with
 * no site chrome. `/` is the home island; `/?seed=N` is a generated one, so an
 * island someone liked can be shared as a link. `/?open=projects` (or contact, resume, tour…)
 * opens that part of the portfolio at once.
 */
export function WorldPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const seed = parseSeed(searchParams.get('seed')) ?? undefined;
  const open = parseOpenLink(searchParams.get('open'));

  const visitNewIsland = useCallback(() => {
    void navigate(`/?seed=${String(createRandomSeed())}`);
  }, [navigate]);
  const goHome = useCallback(() => {
    void navigate('/');
  }, [navigate]);

  return (
    <div className="world-page">
      <IslandGame
        seed={seed}
        open={open}
        loadingScreen={<RouteLoadingPage carriesOn />}
        onNewIsland={visitNewIsland}
        onHome={goHome}
      />
    </div>
  );
}
