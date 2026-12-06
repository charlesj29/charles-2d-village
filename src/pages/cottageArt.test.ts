import { describe, expect, it } from 'vitest';
import { calendarSeason } from '@/shared/engine/calendar';
import summerIcon from '../../public/favicon.svg?raw';
import { COTTAGE_SIZE, cottageColour, cottageIconSvg, cottageRows } from './cottageArt';

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const count = (rows: readonly string[], letter: string): number =>
  rows.join('').split(letter).length - 1;

describe('the cottage on the loading screen and the tab icon', () => {
  it('every season is 16×16 with a colour for every pixel it paints', () => {
    for (const season of SEASONS) {
      for (const use of ['icon', 'loading'] as const) {
        const rows = cottageRows(season, use);
        expect(rows).toHaveLength(COTTAGE_SIZE);
        for (const row of rows) {
          expect(row).toHaveLength(COTTAGE_SIZE);
          for (const letter of row) {
            if (letter !== '.') expect(cottageColour(letter, use), letter).not.toBeNull();
          }
        }
      }
    }
  });

  it('the icon has its smoke; the loading screen animates its own instead', () => {
    expect(count(cottageRows('winter', 'icon'), 's')).toBeGreaterThan(0);
    expect(count(cottageRows('winter', 'loading'), 's')).toBe(0);
  });

  it('summer is the icon in index.html; the others dress it for the season', () => {
    const summer = cottageRows('summer', 'icon');
    expect(count(cottageRows('winter', 'icon'), 'W')).toBeGreaterThan(20);
    expect(count(cottageRows('spring', 'icon'), 'p')).toBeGreaterThan(1);
    expect(count(cottageRows('autumn', 'icon'), 'a')).toBeGreaterThan(1);
    // The house itself (outline, walls, door) is the same all year.
    for (const season of SEASONS) {
      const rows = cottageRows(season, 'icon');
      expect(count(rows, 'o')).toBe(count(summer, 'o'));
      expect(count(rows, 'd')).toBe(count(summer, 'd'));
    }
    // (index.html links public/favicon.svg until the script swaps in the season's icon.)
    expect(cottageIconSvg('summer')).toBe(summerIcon.trim());
    expect(cottageIconSvg('winter')).toMatch(/^<svg [^>]*viewBox="0 0 16 16"/);
  });

  it('the season comes from the calendar month, winter round New Year', () => {
    expect([11, 0, 3, 6, 9].map(calendarSeason)).toEqual([
      'winter',
      'winter',
      'spring',
      'summer',
      'autumn',
    ]);
  });
});
