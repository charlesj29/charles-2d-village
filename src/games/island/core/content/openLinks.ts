// Links that open straight at one part of the portfolio, for a job application or a message:
// `/?open=projects`, `/?open=contact`, … or `/?open=tour` for the quick tour.
import { PORTFOLIO, type PanelId } from './portfolio';

export type OpenLink = PanelId | 'resume' | 'tour';

const isPanel = (text: string): text is PanelId => Object.hasOwn(PORTFOLIO, text);

/** What a link's `open` asks for; anything unknown is left out (the island just opens as usual). */
export function parseOpenLink(text: string | null): OpenLink | null {
  const wanted = text?.trim().toLowerCase() ?? '';
  if (wanted === 'resume' || wanted === 'tour') return wanted;
  return isPanel(wanted) ? wanted : null;
}
