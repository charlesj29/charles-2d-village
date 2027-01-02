// Upstairs at the inn: the one little room that is always made up, with a seat in the window over the lake.
// Its door leads back down the stairs, not out on to the island.
import { INN, INN_MAP } from './inn';
import type { InteriorDefinition } from './interiors';

export const GUEST_ROOM_MAP = 'guest_room';

/** Where you step off the stairs, down in the inn. */
const STAIRS = INN.furniture.find((item) => item.kind === 'inn_stairs') ?? INN.entry;
const FOOT_OF_THE_STAIRS = { x: STAIRS.x + 1, y: STAIRS.y + 1 };

export const GUEST_ROOM: InteriorDefinition = {
  id: GUEST_ROOM_MAP,
  // prettier-ignore
  rows: [
    'wwwwwwwwwwwww',
    'wwwwwwwwwwwww',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wfffffffffffw',
    'wwwwwwdwwwwww',
  ],
  furniture: [
    { kind: 'guest_bed', x: 1, y: 2 },
    { kind: 'bedside', x: 3, y: 2 },
    { kind: 'lake_window', x: 4, y: 1 },
    { kind: 'window_seat', x: 4, y: 2 },
    { kind: 'washstand', x: 8, y: 2 },
    { kind: 'guest_desk', x: 10, y: 2 },
    { kind: 'rug_round', x: 5, y: 4 },
    { kind: 'armchair_right', x: 9, y: 4 },
    { kind: 'inn_low_table', x: 10, y: 4 },
    { kind: 'armchair_left', x: 11, y: 4 },
    { kind: 'old_suitcase', x: 1, y: 5 },
  ],
  entry: { x: 6, y: 6, facing: 'up' },
  leadsTo: { mapId: INN_MAP, tile: FOOT_OF_THE_STAIRS, facing: 'down' },
};
