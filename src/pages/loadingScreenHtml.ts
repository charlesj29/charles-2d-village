// The loading screen as plain HTML, written into index.html at build time (see vite.config.ts), so
// it shows with the page's first paint, before any script has downloaded. React then puts up its
// own (`RouteLoadingPage`, the same markup: a test keeps them identical) and the first line of
// text fades in. Pure: strings only (the build runs it in Node).
// (Relative, not `@/`: vite.config.ts imports this file, and the alias isn't set up there yet.)
import { calendarSeason, type CalendarSeason } from '../shared/engine/calendar.ts';
import { cottageRuns } from './cottageArt.ts';

const SEASONS: readonly CalendarSeason[] = ['spring', 'summer', 'autumn', 'winter'];
/** As `LoadingCottage`: how many snowflakes, petals or leaves drift past (summer: none). */
export const LOADING_DRIFTERS = 5;
const MONTHS = 12;

/** What `LoadingCottage` renders for the season. */
export function loadingCottageHtml(season: CalendarSeason): string {
  const rects = cottageRuns(season, 'loading')
    .map((run) => {
      const window = run.letter === 'L' ? ' class="loading-cottage__window"' : '';
      return `<rect x="${String(run.x)}" y="${String(run.y)}" width="${String(run.width)}" height="1" fill="${run.colour}"${window}></rect>`;
    })
    .join('');
  const puffs = '<span class="loading-cottage__puff"></span>'.repeat(3);
  const drift =
    season === 'summer'
      ? ''
      : '<span class="loading-cottage__drift"></span>'.repeat(LOADING_DRIFTERS);
  return (
    `<div class="loading-cottage is-${season}" aria-hidden="true">` +
    `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="loading-cottage__house">${rects}</svg>` +
    `${puffs}${drift}</div>`
  );
}

/**
 * The whole screen for the season: the cottage, and room for the line of text (blank until React
 * takes over and fades the first one in, so nothing moves when it does).
 */
export function loadingScreenHtml(season: CalendarSeason): string {
  return (
    `<div class="loading-screen is-${season}" role="status" aria-live="polite">` +
    `${loadingCottageHtml(season)}<p class="loading-screen__message" aria-hidden="true">&nbsp;</p></div>`
  );
}

/**
 * A script for straight after `<div id="root">`: puts up the screen for the visitor's season (by
 * their calendar's month, as the island does).
 */
export function earlyLoadingScript(): string {
  const byMonth = Array.from({ length: MONTHS }, (_, month) => calendarSeason(month));
  const screens = Object.fromEntries(SEASONS.map((season) => [season, loadingScreenHtml(season)]));
  return (
    `<script>(function(){var s=${JSON.stringify(byMonth)}[new Date().getMonth()];` +
    `var h=${JSON.stringify(screens)};var r=document.getElementById('root');` +
    `if(r&&!r.firstChild)r.innerHTML=h[s];})();</script>`
  );
}
