// Inside the tea house: the stove with the kettle and the shelf of tea tins behind Hana's counter on the
// left, a paper screen on the right, and three low tables with a floor cushion either side; where each
// guest sits, and where Hana stands for each job.
import type { TilePoint } from '@/shared/engine/grid';
import type { InteriorDefinition } from './interiors';
import { onTable as cupAt, type RoomSeat, type TableRoom } from './tableRoom';

export const TEA_HOUSE_MAP = 'tea_house';

export const TEA_HOUSE: InteriorDefinition = {
  id: TEA_HOUSE_MAP,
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
    'wfffffffffffffw',
    'wwwwwwwdwwwwwww',
  ],
  furniture: [
    { kind: 'tea_stove', x: 1, y: 2 },
    { kind: 'tea_shelf', x: 3, y: 2 },
    { kind: 'paper_lamp', x: 6, y: 2 },
    { kind: 'tea_scroll', x: 7, y: 1 },
    { kind: 'paper_screen', x: 10, y: 2 },
    { kind: 'bonsai', x: 13, y: 2 },
    // Hana stands behind this, looking out over the room.
    { kind: 'tea_counter', x: 1, y: 4 },
    // By the screen.
    { kind: 'tea_mat', x: 7, y: 3 },
    { kind: 'cushion_right', x: 8, y: 4 },
    { kind: 'low_tea_table', x: 9, y: 4 },
    { kind: 'cushion_left', x: 11, y: 4 },
    // Either side of the door.
    { kind: 'tea_mat', x: 1, y: 6 },
    { kind: 'cushion_right', x: 2, y: 7 },
    { kind: 'low_tea_table', x: 3, y: 7 },
    { kind: 'cushion_left', x: 5, y: 7 },
    { kind: 'tea_mat', x: 8, y: 6 },
    { kind: 'cushion_right', x: 9, y: 7 },
    { kind: 'low_tea_table', x: 10, y: 7 },
    { kind: 'cushion_left', x: 12, y: 7 },
    { kind: 'plant', x: 13, y: 9 },
  ],
  entry: { x: 7, y: 9, facing: 'up' },
};

/** A table's two places: a cushion either side, the cup before it, tea poured from the near side. */
const placesAt = (table: TilePoint): readonly RoomSeat[] => [
  {
    chair: { x: table.x - 1, y: table.y },
    serve: { tile: { x: table.x, y: table.y + 1 }, facing: 'up' },
    bowl: cupAt(table, 3, 6),
  },
  {
    chair: { x: table.x + 2, y: table.y },
    serve: { tile: { x: table.x + 1, y: table.y + 1 }, facing: 'up' },
    bowl: cupAt(table, 22, 6),
  },
];

/** Guests take the table by the screen first, then the ones by the door. */
export const TEA_TABLES: TableRoom = {
  doormat: { x: 7, y: 10 },
  seats: [
    { x: 9, y: 4 },
    { x: 3, y: 7 },
    { x: 10, y: 7 },
  ].flatMap(placesAt),
  counter: { tile: { x: 3, y: 3 }, facing: 'down' },
  pot: { tile: { x: 1, y: 3 }, facing: 'up' },
};
