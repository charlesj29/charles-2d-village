// Inside the village inn: the stone hearth with the soup pot over the fire and two armchairs before
// it, the counter with its stools on the right, the stairs up to the rooms on the left, and two
// tables; where each guest sits, and where the innkeeper stands for each job.
import type { TilePoint } from '@/shared/engine/grid';
import type { InteriorDefinition } from './interiors';
import { onTable as bowlAt, type RoomSeat, type RoomSpot, type TableRoom } from './tableRoom';

export const INN_MAP = 'inn';

export const INN: InteriorDefinition = {
  id: INN_MAP,
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwww',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wfffffffffffffffw',
    'wwwwwwwwdwwwwwwww',
  ],
  furniture: [
    { kind: 'inn_stairs', x: 1, y: 2 },
    { kind: 'painting_fox', x: 4, y: 1 },
    { kind: 'floor_lamp', x: 6, y: 2 },
    { kind: 'inn_hearth', x: 7, y: 2 },
    { kind: 'key_rack', x: 11, y: 1 },
    { kind: 'inn_shelf', x: 12, y: 2 },
    // The innkeeper stands behind this, looking out over the room.
    { kind: 'inn_bar', x: 12, y: 4 },
    { kind: 'bar_stool', x: 13, y: 5 },
    { kind: 'bar_stool', x: 15, y: 5 },
    // By the fire.
    { kind: 'inn_rug', x: 6, y: 4 },
    { kind: 'armchair_right', x: 7, y: 4 },
    { kind: 'inn_low_table', x: 8, y: 4 },
    { kind: 'armchair_left', x: 9, y: 4 },
    // The tables.
    { kind: 'chair_right', x: 2, y: 7 },
    { kind: 'inn_table_draughts', x: 3, y: 7 },
    { kind: 'chair_left', x: 5, y: 7 },
    { kind: 'chair_right', x: 11, y: 7 },
    { kind: 'inn_table', x: 12, y: 7 },
    { kind: 'chair_left', x: 14, y: 7 },
    { kind: 'plant', x: 1, y: 10 },
    { kind: 'plant', x: 15, y: 10 },
  ],
  entry: { x: 8, y: 10, facing: 'up' },
};

/** The doormat: where the guests come in and go out. */
export const INN_DOORMAT: TilePoint = { x: 8, y: 11 };

/** In the order guests take them: by the fire first, then the tables, then the counter. */
export const INN_SEATS: readonly RoomSeat[] = [
  {
    chair: { x: 7, y: 4 },
    serve: { tile: { x: 8, y: 5 }, facing: 'up' },
    bowl: bowlAt({ x: 8, y: 4 }, 0, 6),
  },
  {
    chair: { x: 9, y: 4 },
    serve: { tile: { x: 8, y: 5 }, facing: 'up' },
    bowl: bowlAt({ x: 8, y: 4 }, 7, 7),
  },
  {
    chair: { x: 2, y: 7 },
    serve: { tile: { x: 3, y: 8 }, facing: 'up' },
    bowl: bowlAt({ x: 3, y: 7 }, 1, 3),
  },
  {
    chair: { x: 5, y: 7 },
    serve: { tile: { x: 4, y: 8 }, facing: 'up' },
    bowl: bowlAt({ x: 3, y: 7 }, 22, 3),
  },
  {
    chair: { x: 11, y: 7 },
    serve: { tile: { x: 12, y: 8 }, facing: 'up' },
    bowl: bowlAt({ x: 12, y: 7 }, 1, 3),
  },
  {
    chair: { x: 14, y: 7 },
    serve: { tile: { x: 13, y: 8 }, facing: 'up' },
    bowl: bowlAt({ x: 12, y: 7 }, 22, 3),
  },
  {
    chair: { x: 13, y: 5 },
    serve: { tile: { x: 13, y: 3 }, facing: 'down' },
    bowl: bowlAt({ x: 13, y: 4 }, 14, 2),
  },
  {
    chair: { x: 15, y: 5 },
    serve: { tile: { x: 15, y: 3 }, facing: 'down' },
    bowl: bowlAt({ x: 15, y: 4 }, -7, 2),
  },
];

/** Behind the counter, and at the soup pot over the fire. */
export const INN_COUNTER: RoomSpot = { tile: { x: 14, y: 3 }, facing: 'down' };
export const INN_POT: RoomSpot = { tile: { x: 8, y: 3 }, facing: 'up' };

export const INN_TABLES: TableRoom = {
  doormat: INN_DOORMAT,
  seats: INN_SEATS,
  counter: INN_COUNTER,
  pot: INN_POT,
};
