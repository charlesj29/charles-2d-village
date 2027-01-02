// Inside Old Tom's farmhouse: the range and the dresser behind his worktable on the left, a fireside
// corner for him and a hen below it, and one long table for everybody; where each guest sits, and where
// Old Tom stands for each job.
import type { InteriorDefinition } from './interiors';
import { onTable as bowlAt, type RoomSeat, type TableRoom } from './tableRoom';

export const FARMHOUSE_MAP = 'farmhouse';

export const FARMHOUSE: InteriorDefinition = {
  id: FARMHOUSE_MAP,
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
    { kind: 'farm_range', x: 1, y: 2 },
    { kind: 'farm_dresser', x: 4, y: 2 },
    { kind: 'farm_clock', x: 7, y: 2 },
    { kind: 'farm_pantry', x: 11, y: 1 },
    { kind: 'farm_crate', x: 13, y: 2 },
    // Old Tom cooks behind this, looking out over the room.
    { kind: 'farm_worktable', x: 1, y: 4 },
    // His chair, and the hen's basket.
    { kind: 'rag_rug', x: 1, y: 6 },
    { kind: 'armchair_right', x: 1, y: 6 },
    { kind: 'hen_basket', x: 3, y: 6 },
    { kind: 'farm_boots', x: 5, y: 8 },
    { kind: 'chair_right', x: 6, y: 6 },
    { kind: 'farm_table', x: 7, y: 6 },
    { kind: 'chair_left', x: 12, y: 6 },
    { kind: 'farm_stool', x: 8, y: 7 },
    { kind: 'farm_stool', x: 9, y: 7 },
    { kind: 'farm_stool', x: 10, y: 7 },
    { kind: 'plant', x: 13, y: 9 },
  ],
  entry: { x: 7, y: 9, facing: 'up' },
};

const TABLE = { x: 7, y: 6 } as const;
/** From behind the table, across it. */
const across = (x: number): RoomSeat['serve'] => ({ tile: { x, y: 5 }, facing: 'down' });
const stool = (x: number): RoomSeat => ({
  chair: { x, y: 7 },
  serve: across(x),
  bowl: bowlAt(TABLE, (x - TABLE.x) * 16 + 3, 4),
});

/** Guests take the ends of the table first, then the stools. */
export const FARM_TABLES: TableRoom = {
  doormat: { x: 7, y: 10 },
  seats: [
    { chair: { x: 6, y: 6 }, serve: across(7), bowl: bowlAt(TABLE, 4, 3) },
    { chair: { x: 12, y: 6 }, serve: across(11), bowl: bowlAt(TABLE, 66, 3) },
    stool(9),
    stool(8),
    stool(10),
  ],
  counter: { tile: { x: 3, y: 3 }, facing: 'down' },
  pot: { tile: { x: 2, y: 3 }, facing: 'up' },
};
