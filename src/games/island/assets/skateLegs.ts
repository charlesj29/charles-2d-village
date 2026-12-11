// Skating legs (for `playerFrames.ts`): from the front, one leg pushes out to the side while the
// other carries the weight; the blades are a steel line under each boot.
import { PLAYER_HEIGHT, type Rows } from './playerPixels';

/** The steel of a skate's blade (`x`): shared by everyone, whatever their own colours. */
export const SKATE_BLADE_PIXEL = 'x';
export const SKATE_BLADE_COLOUR = '#dde4ec';

/** Legs are the frame's last five rows. */
const LEG_ROWS = 5;

/**
 * From the front: the left foot (as seen) pushed out to the side, its blade on the ice; the right
 * leg under the body. (The other foot's push is this mirrored.)
 */
export const FRONT_SKATE_PUSH: Rows = [
  '...oppppppppo...',
  '..oppppoopppo...',
  '.oPPpo..opPPo...',
  'okkko...okkko...',
  'ooooo...ooooo...',
];

/** Blades under the boots: the outline just under a boot (`k`) becomes steel. */
export function withBlades(rows: Rows): string[] {
  return rows.map((row, y) => {
    const above = rows[y - 1];
    if (y < PLAYER_HEIGHT - LEG_ROWS + 1 || !above) return row;
    return [...row].map((c, x) => (c === 'o' && above[x] === 'k' ? SKATE_BLADE_PIXEL : c)).join('');
  });
}
