import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LoadingCottage } from './LoadingCottage';
import { earlyLoadingScript, loadingCottageHtml, loadingScreenHtml } from './loadingScreenHtml';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

describe('the loading screen in index.html', () => {
  it('is the same cottage React puts up, in every season', () => {
    for (const season of SEASONS) {
      expect(loadingCottageHtml(season)).toBe(
        renderToStaticMarkup(createElement(LoadingCottage, { season })),
      );
    }
  });

  it('has the screen, and room for the line of text', () => {
    const html = loadingScreenHtml('winter');
    expect(html).toMatch(/^<div class="loading-screen is-winter" role="status"/);
    expect(html).toContain('class="loading-screen__message"');
  });

  it("picks the visitor's season by month", () => {
    const script = earlyLoadingScript();
    const months = JSON.parse(/var s=(\[[^\]]*\])/.exec(script)?.[1] ?? '[]') as string[];
    expect(months).toHaveLength(12);
    expect(months[0]).toBe('winter');
    expect(months[6]).toBe('summer');
    for (const season of SEASONS) expect(script).toContain(`is-${season}`);
  });
});
