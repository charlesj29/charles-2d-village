// The tab icon follows the season the island opens in: index.html links the summer cottage (so
// there is always an icon, even before scripts run), and this swaps in the season's own, as SVG
// and as a 32 px PNG for browsers that don't take SVG icons.
import { calendarSeason, type CalendarSeason } from '@/shared/engine/calendar';
import { COTTAGE_SIZE, cottageIconSvg, cottageRuns } from '@/pages/cottageArt';

/** The PNG icon's size: two screen pixels per art pixel. */
const PNG_SIZE = 32;

function pngIcon(season: CalendarSeason): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = PNG_SIZE;
  canvas.height = PNG_SIZE;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const scale = PNG_SIZE / COTTAGE_SIZE;
  for (const run of cottageRuns(season, 'icon')) {
    context.fillStyle = run.colour;
    context.fillRect(run.x * scale, run.y * scale, run.width * scale, scale);
  }
  return canvas.toDataURL('image/png');
}

/** Points the page's icon links at today's season (summer's is already the one in index.html). */
export function showSeasonalIcon(now: Date = new Date()): void {
  const season = calendarSeason(now.getMonth());
  if (season === 'summer') return;
  const svg = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
  if (svg) svg.href = `data:image/svg+xml,${encodeURIComponent(cottageIconSvg(season))}`;
  const png = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/png"]');
  const pngHref = png ? pngIcon(season) : null;
  if (png && pngHref) png.href = pngHref;
}
