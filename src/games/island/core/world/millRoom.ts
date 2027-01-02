// Inside the windmill: the great gears and the millstones along the back wall, the rope that sets the stones
// turning, and the handcart the flour goes down to the bakery on.
import type { InteriorDefinition } from './interiors';

export const MILL_MAP = 'windmill';

export const MILL: InteriorDefinition = {
  id: MILL_MAP,
  walls: 'limewash',
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwww',
    'wwwwwwwwwwwww',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wwwwwwdwwwwww',
  ],
  furniture: [
    // (The wall's windows are at 8 and 10.)
    { kind: 'mill_gears', x: 1, y: 2 },
    { kind: 'millstones', x: 5, y: 2 },
    { kind: 'flour_spill', x: 5, y: 3 },
    { kind: 'mill_rope', x: 9, y: 1 },
    { kind: 'mill_ladder', x: 11, y: 2 },
    { kind: 'flour_cart', x: 8, y: 5 },
    { kind: 'sieve_table', x: 3, y: 5 },
    { kind: 'grain_sacks', x: 1, y: 6 },
  ],
  entry: { x: 6, y: 7, facing: 'up' },
};
