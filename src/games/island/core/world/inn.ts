// Inside the village inn: the stone hearth with the soup pot over the fire and two armchairs before
// it, the counter with its stools on the right, the stairs up to the rooms on the left, and two
// tables; where each guest sits, and where the innkeeper stands for each job.
import type { TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';
import type { InteriorDefinition } from './interiors';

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

/** Where someone stands, and which way they face there. */
export interface InnSpot {
  readonly tile: TilePoint;
  readonly facing: Direction;
}

export interface InnSeat {
  /** The chair's tile (you stand on the one below it to sit down). */
  readonly chair: TilePoint;
  /** Where the innkeeper brings your bowl from, and where it is set down (map px: left, bottom). */
  readonly serve: InnSpot;
  readonly bowl: { readonly x: number; readonly y: number };
}

const TILE = 16;
/** A bowl on a table's near edge, by the chair on that side of it (a bowl is 9 px wide). */
const bowlAt = (table: TilePoint, dx: number, dy: number): { x: number; y: number } => ({
  x: table.x * TILE + dx,
  y: table.y * TILE + dy,
});

/** In the order guests take them: by the fire first, then the tables, then the counter. */
export const INN_SEATS: readonly InnSeat[] = [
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
export const INN_COUNTER: InnSpot = { tile: { x: 14, y: 3 }, facing: 'down' };
export const INN_POT: InnSpot = { tile: { x: 8, y: 3 }, facing: 'up' };
