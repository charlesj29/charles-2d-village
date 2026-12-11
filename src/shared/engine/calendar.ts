// The season a calendar month falls in. Shared so the site's loading screen and tab icon can
// dress the cottage for the season the island will open in, without loading the game. Pure.

export type CalendarSeason = 'spring' | 'summer' | 'autumn' | 'winter';

/** The season a calendar month falls in (0 = January), as in the north: winter round New Year. */
export function calendarSeason(month: number): CalendarSeason {
  const m = ((Math.floor(month) % 12) + 12) % 12;
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

/**
 * New Year on the calendar: New Year's Eve or New Year's Day (`month` 0 = January). The island
 * keeps it on every evening it can while the date lasts.
 */
export function isNewYear(month: number, dayOfMonth: number): boolean {
  return (month === 11 && dayOfMonth === 31) || (month === 0 && dayOfMonth === 1);
}
