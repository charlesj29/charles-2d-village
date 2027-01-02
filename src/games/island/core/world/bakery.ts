// Inside the baker's shop: the oven and the kneading table on the left, the shelves and the counter on
// the right, a table for two by the door; and where the baker does each job (systems/bakery.ts).
import type { TilePoint } from '@/shared/engine/grid';
import type { InteriorDefinition } from './interiors';
import type { RoomSpot } from './tableRoom';

export const BAKERY_MAP = 'bakery';

export const BAKERY: InteriorDefinition = {
  id: BAKERY_MAP,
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
    { kind: 'brick_oven', x: 1, y: 2 },
    { kind: 'oven_hearth', x: 1, y: 3 },
    { kind: 'copper_pans', x: 5, y: 1 },
    { kind: 'flour_sacks', x: 5, y: 2 },
    { kind: 'bread_shelf', x: 7, y: 2 },
    // The chalkboard hangs over the counter, between the windows.
    { kind: 'menu_board', x: 11, y: 1 },
    { kind: 'baguette_basket', x: 13, y: 2 },
    // The baker stands behind these two, looking out over them.
    { kind: 'floor_lamp', x: 1, y: 6 },
    { kind: 'dough_table', x: 2, y: 5 },
    { kind: 'bakery_counter', x: 9, y: 5 },
    { kind: 'rug', x: 6, y: 6 },
    // Somewhere to sit with your bun.
    { kind: 'chair_right', x: 9, y: 7 },
    { kind: 'table', x: 10, y: 7 },
    { kind: 'chair_left', x: 12, y: 7 },
    { kind: 'plant', x: 1, y: 8 },
    { kind: 'plant', x: 13, y: 8 },
  ],
  entry: { x: 7, y: 8, facing: 'up' },
};

/** The doormat: where the baker comes in and goes out. */
export const BAKERY_DOOR: TilePoint = { x: 7, y: 9 };

export type BakerJob = 'knead' | 'oven' | 'shelf' | 'counter';

/** The baker's round, in order: dough to the oven, bread to the shelves, a while at the counter. */
export const BAKER_STATIONS: readonly (RoomSpot & { readonly job: BakerJob })[] = [
  { job: 'knead', tile: { x: 3, y: 4 }, facing: 'down' },
  { job: 'oven', tile: { x: 2, y: 3 }, facing: 'up' },
  { job: 'shelf', tile: { x: 8, y: 3 }, facing: 'up' },
  { job: 'counter', tile: { x: 10, y: 4 }, facing: 'down' },
];
export const BAKERY_WORK = { doormat: BAKERY_DOOR, stations: BAKER_STATIONS } as const;
