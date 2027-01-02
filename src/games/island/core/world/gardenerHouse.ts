// Inside Poppy and Nell's house: two halves with a chalk line down the middle. Nell's is the tidy one on the
// left (brooms by size, lanterns to polish, the map of the village); Poppy's, by the windows, is a jungle that
// has begun to cross the line. And where each of them stands for what they do at home.
import type { TilePoint } from '@/shared/engine/grid';
import type { Station, Workplace } from '../systems/roomShift';
import type { InteriorDefinition } from './interiors';

export const GARDENER_HOUSE_MAP = 'gardener_house';

export const GARDENER_HOUSE: InteriorDefinition = {
  id: GARDENER_HOUSE_MAP,
  walls: 'limewash',
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwww',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wfffffffffffffw',
    'wwwwwwwdwwwwwww',
  ],
  furniture: [
    // Nell's half.
    { kind: 'broom_rack', x: 1, y: 2 },
    { kind: 'village_map', x: 3, y: 1 },
    { kind: 'neat_bed', x: 5, y: 2 },
    { kind: 'lantern_bench', x: 1, y: 5 },
    { kind: 'lost_box', x: 1, y: 7 },
    // Poppy's, where the light is (nothing tall stands before the windows, at 8, 10 and 13).
    { kind: 'seedling_table', x: 8, y: 2 },
    { kind: 'your_pot', x: 10, y: 2 },
    { kind: 'hanging_ferns', x: 11, y: 1 },
    { kind: 'big_leaves', x: 13, y: 2 },
    { kind: 'hammock', x: 11, y: 4 },
    { kind: 'jungle_pots', x: 11, y: 7 },
    // The line, and the table that stands on it.
    { kind: 'house_line', x: 7, y: 4 },
    { kind: 'chair_right', x: 5, y: 5 },
    { kind: 'halves_table', x: 6, y: 5 },
    { kind: 'chair_left', x: 9, y: 5 },
  ],
  entry: { x: 7, y: 8, facing: 'up' },
};

export type GardenerJob =
  'seedlings' | 'jungle' | 'ferns' | 'table' | 'lanterns' | 'map' | 'brooms' | 'visit';

const DOORMAT: TilePoint = { x: 7, y: 9 };
const place = (...stations: Station<GardenerJob>[]): Workplace<GardenerJob> => ({
  doormat: DOORMAT,
  stations,
});

export const POPPY_AT_HOME = place(
  { job: 'seedlings', tile: { x: 9, y: 3 }, facing: 'up' },
  { job: 'jungle', tile: { x: 12, y: 6 }, facing: 'down' },
  { job: 'table', tile: { x: 8, y: 6 }, facing: 'up' },
  { job: 'ferns', tile: { x: 12, y: 2 }, facing: 'up' },
);
export const NELL_AT_HOME = place(
  { job: 'lanterns', tile: { x: 2, y: 6 }, facing: 'up' },
  { job: 'map', tile: { x: 4, y: 2 }, facing: 'up' },
  { job: 'table', tile: { x: 6, y: 6 }, facing: 'up' },
  { job: 'brooms', tile: { x: 1, y: 3 }, facing: 'up' },
);
/** Where whoever else is in stands: out of the way of anybody going past. */
export const GARDENER_GUEST_SPOTS: readonly Workplace<GardenerJob>[] = [
  place({ job: 'visit', tile: { x: 7, y: 3 }, facing: 'down' }),
  place({ job: 'visit', tile: { x: 9, y: 8 }, facing: 'left' }),
  place({ job: 'visit', tile: { x: 4, y: 8 }, facing: 'right' }),
  place({ job: 'visit', tile: { x: 13, y: 3 }, facing: 'left' }),
];
