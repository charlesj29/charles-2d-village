import { beforeEach, describe, expect, it } from 'vitest';
import { closeResume, linkStart, openPortfolioFromLink } from './linkStart';
import { useIslandUiStore } from './state';

const ui = useIslandUiStore.getState;

describe('a direct link, opened ahead of the island', () => {
  beforeEach(() => {
    useIslandUiStore.setState({ openedLink: null, panel: null, isResumeOpen: false });
  });

  it('opens its page at once; the quick tour and anything unknown wait for the island', () => {
    for (const search of ['', '?seed=5', '?open=tour', '?open=nothing']) {
      openPortfolioFromLink(search);
      expect(ui().openedLink, search).toBeNull();
      expect(ui().panel, search).toBeNull();
    }
    openPortfolioFromLink('?open=projects');
    expect(ui().panel).toEqual({ id: 'projects', page: 0 });
    expect(ui().isResumeOpen).toBe(false);
  });

  it('the island takes over at the page the visitor has reached', () => {
    openPortfolioFromLink('?open=projects');
    ui().setPanelPage(2);
    expect(linkStart('projects', ui())).toEqual({
      panel: { id: 'projects', page: 2 },
      resume: false,
    });
  });

  it('closed while the island was on its way: it stays closed', () => {
    openPortfolioFromLink('?open=contact');
    ui().closePanel();
    expect(linkStart('contact', ui())).toEqual({ panel: null, resume: false });

    openPortfolioFromLink('?open=resume');
    expect(linkStart('resume', ui())).toEqual({ panel: null, resume: true });
    closeResume();
    expect(linkStart('resume', ui())).toEqual({ panel: null, resume: false });
  });

  it('a link followed later, on the island, opens its page; no link opens nothing', () => {
    expect(linkStart('skills', ui()).panel).toEqual({ id: 'skills', page: 0 });
    expect(linkStart('resume', ui()).resume).toBe(true);
    expect(linkStart(null, ui())).toEqual({ panel: null, resume: false });
    expect(linkStart('tour', ui())).toEqual({ panel: null, resume: false });
  });
});
