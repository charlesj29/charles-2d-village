import type { JSX } from 'react';
import { PORTFOLIO, type PanelId } from '../core/content/portfolio';
import { PortfolioPageView } from './PortfolioPageView';
import './portfolioPanel.css';
import './resume.css';

/** Contact right after the introduction: busy visitors look for it first. */
const SECTIONS: readonly PanelId[] = [
  'contact',
  'projects',
  'experience',
  'skills',
  'highlights',
  'education',
];

/** The whole portfolio, one part after another. Same content as the studio (one source). */
export function ResumePages(): JSX.Element {
  const [intro] = PORTFOLIO.about.pages;
  return (
    <>
      {intro && (
        <header className="resume-intro">
          <PortfolioPageView page={intro} />
        </header>
      )}
      {SECTIONS.map((id) => (
        <section key={id} className="resume-section" aria-label={PORTFOLIO[id].heading}>
          <h2 className="resume-heading">{PORTFOLIO[id].heading}</h2>
          {PORTFOLIO[id].pages.map((page) => (
            <PortfolioPageView key={page.title} page={page} />
          ))}
        </section>
      ))}
    </>
  );
}
