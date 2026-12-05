// Helpers for building villagers' bodies from the explorer's torso shapes.
import type { Rows } from './playerPixels';

/** Any letter that paints (not transparent, not outline). */
export const COLOURED = /[^.o]/;

/**
 * Removes the explorer's backpack (b/B) from a side-view torso and repairs
 * the outline: stray outline pixels go, and the exposed edge gets one.
 */
export function withoutBackpack(rows: Rows): string[] {
  const grid = rows.map((row) => [...row].map((c) => (c === 'b' || c === 'B' ? '.' : c)));
  const at = (x: number, y: number): string => grid[y]?.[x] ?? '.';
  const near = (x: number, y: number, test: (c: string) => boolean): boolean =>
    [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(test);
  const pruned = grid.map((row, y) =>
    row.map((c, x) => (c === 'o' && !near(x, y, (n) => COLOURED.test(n)) ? '.' : c)),
  );
  const coloured = (c: string | undefined): boolean => c !== undefined && COLOURED.test(c);
  return pruned.map((row) =>
    row
      .map((c, x) => (c === '.' && (coloured(row[x - 1]) || coloured(row[x + 1])) ? 'o' : c))
      .join(''),
  );
}
