import { describe, expect, it } from 'vitest';
import { calendarSeason, isNewYear } from './calendar';

describe('the calendar', () => {
  it('puts winter round New Year, as in the north', () => {
    expect([11, 0, 1].map(calendarSeason)).toEqual(['winter', 'winter', 'winter']);
    expect([2, 5, 8].map(calendarSeason)).toEqual(['spring', 'summer', 'autumn']);
  });

  it('keeps New Year on New Year\u2019s Eve and New Year\u2019s Day only', () => {
    expect(isNewYear(11, 31)).toBe(true);
    expect(isNewYear(0, 1)).toBe(true);
    expect(isNewYear(11, 30)).toBe(false);
    expect(isNewYear(0, 2)).toBe(false);
    expect(isNewYear(5, 31)).toBe(false);
  });
});
