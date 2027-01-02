// Inside the kid's family's house: Bruno's workbench and the fire on the left, Rosa's flowers under the
// window, the kids' bunk, one table in the middle, music and fishing rods in one corner and crayons in
// another; and where Rosa, Bruno and whoever drops in stand.
import type { TilePoint } from '@/shared/engine/grid';
import type { Station, Workplace } from '../systems/roomShift';
import type { InteriorDefinition } from './interiors';

export const FAMILY_HOUSE_MAP = 'family_house';

export const FAMILY_HOUSE: InteriorDefinition = {
  id: FAMILY_HOUSE_MAP,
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
    // (Nothing tall stands before the wall's windows, at 8, 10 and 13.)
    { kind: 'toy_bench', x: 1, y: 2 },
    { kind: 'fireplace', x: 4, y: 2 },
    { kind: 'kids_drawings', x: 6, y: 1 },
    { kind: 'vase_table', x: 8, y: 2 },
    { kind: 'bunk_bed', x: 11, y: 2 },
    { kind: 'plant', x: 13, y: 2 },
    { kind: 'rag_rug', x: 5, y: 5 },
    { kind: 'chair_right', x: 4, y: 5 },
    { kind: 'family_table', x: 5, y: 5 },
    { kind: 'chair_left', x: 8, y: 5 },
    { kind: 'house_guitar', x: 1, y: 4 },
    { kind: 'rod_stand', x: 2, y: 4 },
    { kind: 'rug_round', x: 10, y: 5 },
    { kind: 'small_stool', x: 11, y: 5 },
    { kind: 'drawing_table', x: 11, y: 6 },
    { kind: 'toy_box', x: 1, y: 7 },
  ],
  entry: { x: 7, y: 8, facing: 'up' },
};

export type FamilyJob = 'flowers' | 'fire' | 'table' | 'kid' | 'bench' | 'window' | 'visit';

const DOORMAT: TilePoint = { x: 7, y: 9 };
const place = (...stations: Station<FamilyJob>[]): Workplace<FamilyJob> => ({
  doormat: DOORMAT,
  stations,
});

/** What the two of them do at home, in order. */
export const ROSA_AT_HOME = place(
  { job: 'flowers', tile: { x: 8, y: 3 }, facing: 'up' },
  { job: 'table', tile: { x: 6, y: 4 }, facing: 'down' },
  { job: 'fire', tile: { x: 5, y: 3 }, facing: 'up' },
  { job: 'kid', tile: { x: 13, y: 6 }, facing: 'left' },
);
export const BRUNO_AT_HOME = place(
  { job: 'bench', tile: { x: 2, y: 3 }, facing: 'up' },
  { job: 'table', tile: { x: 6, y: 6 }, facing: 'up' },
  { job: 'window', tile: { x: 10, y: 3 }, facing: 'up' },
);
/** Where whoever else is in stands: others who live here, and friends who drop in. */
export const FAMILY_GUEST_SPOTS: readonly Workplace<FamilyJob>[] = [
  place({ job: 'visit', tile: { x: 5, y: 7 }, facing: 'right' }),
  place({ job: 'visit', tile: { x: 9, y: 6 }, facing: 'left' }),
  place({ job: 'visit', tile: { x: 7, y: 4 }, facing: 'down' }),
  place({ job: 'visit', tile: { x: 3, y: 5 }, facing: 'right' }),
];
