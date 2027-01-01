import type { JSX } from 'react';
import { PortfolioPanel } from './PortfolioPanel';
import { ResumeView } from './ResumeView';

/**
 * The portfolio's cards over the whole site. They stand outside the game, so a direct link shows
 * its page at once and keeps it (page, scroll and all) while the island arrives behind it.
 */
export function PortfolioLayer(): JSX.Element {
  return (
    <>
      <ResumeView />
      <PortfolioPanel />
    </>
  );
}
