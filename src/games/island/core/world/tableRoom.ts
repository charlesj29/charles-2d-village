// A room where guests sit down and are brought something: the inn's soup, the tea house's tea. Where
// each seat is, where it is served from, and where whoever serves stands meanwhile.
import type { TilePoint } from '@/shared/engine/grid';
import type { Direction } from '../entities/player';

/** Where someone stands, and which way they face there. */
export interface RoomSpot {
  readonly tile: TilePoint;
  readonly facing: Direction;
}

export interface RoomSeat {
  /** The chair's tile (you stand on the one below it to sit down). */
  readonly chair: TilePoint;
  /** Where your bowl (or cup) is brought from, and where it is set down (map px: left, bottom). */
  readonly serve: RoomSpot;
  readonly bowl: { readonly x: number; readonly y: number };
}

export interface TableRoom {
  /** The doormat: where the guests come in and go out. */
  readonly doormat: TilePoint;
  /** In the order guests take them. */
  readonly seats: readonly RoomSeat[];
  /** Behind the counter, and at the pot (or the kettle). */
  readonly counter: RoomSpot;
  readonly pot: RoomSpot;
}

const TILE = 16;
/** A bowl on a table: from the table's tile, in map px. */
export const onTable = (
  table: TilePoint,
  dx: number,
  dy: number,
): { readonly x: number; readonly y: number } => ({
  x: table.x * TILE + dx,
  y: table.y * TILE + dy,
});
