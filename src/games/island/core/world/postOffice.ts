// Inside the post office: the wall of pigeonholes and the sorting table on the left, the parcel shelf and
// the counter on the right, a desk by the door to write a letter at; and where Pip does each job.
import type { InteriorDefinition } from './interiors';
import type { RoomSpot } from './tableRoom';

export const POST_OFFICE_MAP = 'post_office';

export const POST_OFFICE: InteriorDefinition = {
  id: POST_OFFICE_MAP,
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
    { kind: 'pigeonholes', x: 1, y: 2 },
    { kind: 'parcel_shelf', x: 5, y: 2 },
    { kind: 'mail_sacks', x: 8, y: 2 },
    { kind: 'route_map', x: 11, y: 1 },
    { kind: 'floor_lamp', x: 13, y: 2 },
    // Pip stands behind these two, looking out over them.
    { kind: 'sorting_table', x: 2, y: 5 },
    { kind: 'post_counter', x: 8, y: 5 },
    { kind: 'rug', x: 6, y: 6 },
    // Somewhere to write a letter.
    { kind: 'chair_right', x: 1, y: 7 },
    { kind: 'writing_desk', x: 2, y: 7 },
    { kind: 'parcel_pile', x: 12, y: 7 },
    { kind: 'plant', x: 13, y: 5 },
  ],
  entry: { x: 7, y: 8, facing: 'up' },
};

export type PostJob = 'sort' | 'pigeonholes' | 'parcels' | 'counter';

/** Pip's work indoors, in order: letters sorted, each into its pigeonhole, a parcel fetched for the counter. */
export const POST_STATIONS: readonly (RoomSpot & { readonly job: PostJob })[] = [
  { job: 'sort', tile: { x: 3, y: 4 }, facing: 'down' },
  { job: 'pigeonholes', tile: { x: 3, y: 3 }, facing: 'up' },
  { job: 'parcels', tile: { x: 6, y: 3 }, facing: 'up' },
  { job: 'counter', tile: { x: 9, y: 4 }, facing: 'down' },
];
export const POST_WORK = { doormat: { x: 7, y: 9 }, stations: POST_STATIONS } as const;
