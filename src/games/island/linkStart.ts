// A direct link (`/?open=projects`): its page opens before the island is there, and the island then
// takes over from wherever the visitor has got to.
import { parseOpenLink, type OpenLink } from './core/content/openLinks';
import type { PanelOpen } from './core/systems/interaction';
import { useIslandUiStore, type IslandUiState } from './state';

/** Opens what the address asks for, at once. (The quick tour needs the island: that one waits.) */
export function openPortfolioFromLink(search: string): void {
  const open = parseOpenLink(new URLSearchParams(search).get('open'));
  if (open !== null && open !== 'tour') useIslandUiStore.getState().openFromLink(open);
}

/** The Résumé card away: the page underneath is the whole portfolio already. */
export function closeResume(): void {
  useIslandUiStore.getState().setResumeOpen(false);
}

export interface LinkStart {
  readonly panel: PanelOpen | null;
  readonly resume: boolean;
}

/**
 * What a link still has open when the island starts: the page the visitor is on by now, nothing if
 * they have closed it, or the link's own page if it hasn't been opened yet.
 */
export function linkStart(
  open: OpenLink | null,
  ui: Pick<IslandUiState, 'openedLink' | 'panel' | 'isResumeOpen'>,
): LinkStart {
  if (open === null || open === 'tour') return { panel: null, resume: false };
  if (ui.openedLink === open) return { panel: ui.panel, resume: ui.isResumeOpen };
  return open === 'resume'
    ? { panel: null, resume: true }
    : { panel: { id: open, page: 0 }, resume: false };
}
