// Inside Bram's cabin in the woods: one small room of logs with an iron stove, a bench where a block of wood
// turns into an animal, the shelf they live on afterwards, and a knitted bear for a rug.
import type { TilePoint } from '@/shared/engine/grid';
import type { Station, Workplace } from '../systems/roomShift';
import type { InteriorDefinition } from './interiors';

export const BRAMS_CABIN_MAP = 'brams_cabin';

export const BRAMS_CABIN: InteriorDefinition = {
  id: BRAMS_CABIN_MAP,
  walls: 'logs',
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
    { kind: 'log_bed', x: 1, y: 2 },
    { kind: 'carved_shelf', x: 3, y: 1 },
    { kind: 'iron_stove', x: 6, y: 2 },
    { kind: 'log_stack', x: 9, y: 2 },
    { kind: 'snowshoes', x: 11, y: 1 },
    { kind: 'bear_rug', x: 5, y: 4 },
    { kind: 'rocking_chair', x: 8, y: 4 },
    { kind: 'carving_bench', x: 2, y: 6 },
    { kind: 'wood_curls', x: 1, y: 7 },
    { kind: 'bram_table', x: 9, y: 6 },
  ],
  entry: { x: 6, y: 7, facing: 'up' },
};

export type BramJob = 'carve' | 'stove' | 'logs' | 'table' | 'visit';

const DOORMAT: TilePoint = { x: 6, y: 8 };
const place = (...stations: Station<BramJob>[]): Workplace<BramJob> => ({
  doormat: DOORMAT,
  stations,
});

export const BRAM_AT_HOME = place(
  { job: 'stove', tile: { x: 6, y: 3 }, facing: 'up' },
  { job: 'carve', tile: { x: 3, y: 7 }, facing: 'up' },
  { job: 'table', tile: { x: 10, y: 7 }, facing: 'up' },
  { job: 'logs', tile: { x: 9, y: 3 }, facing: 'up' },
);
/** Where friends who have walked all the way out here stand. */
export const CABIN_GUEST_SPOTS: readonly Workplace<BramJob>[] = [
  place({ job: 'visit', tile: { x: 7, y: 6 }, facing: 'right' }),
  place({ job: 'visit', tile: { x: 5, y: 6 }, facing: 'left' }),
  place({ job: 'visit', tile: { x: 4, y: 4 }, facing: 'right' }),
];
