// The windmill's measures, shared by its art, its placement and the turning sails: a whitewashed
// tower on a stone footing with a thatched cap, 3 tiles wide. Its 3×2 tiles are the bottom 32 rows
// of the sprite; the tower rises over the tiles behind it. The sails are drawn apart from the
// tower (so they can turn): their hub sits on the front of the cap.
import type { TilePoint } from '@/shared/engine/grid';

export const WINDMILL_SPRITE = { width: 48, height: 80 } as const;
export const WINDMILL_FOOTPRINT = { width: 3, height: 2 } as const;
/** The door is in the middle of its bottom row. */
export const WINDMILL_DOOR: TilePoint = { x: 1, y: 1 };
/** Where the sails turn, in the tower sprite (px from its top-left). */
export const WINDMILL_HUB_AT = { x: 24, y: 20 } as const;
/** The sails' sprite: square, the hub in its middle (on a pixel corner, so it turns evenly). */
export const WINDMILL_SAILS_SIZE = 64;
/** How far each sail reaches from the hub (px). */
export const WINDMILL_SAIL_REACH = 29;
/**
 * The four sails look the same every quarter turn, so frames across one quarter turn are enough
 * for the whole way round.
 */
export const WINDMILL_SAIL_FRAMES = 10;
/** How many tiles above its footprint the tower rises: a tap there counts as on the windmill. */
export const WINDMILL_RISES_TILES = Math.floor(
  (WINDMILL_SPRITE.height - WINDMILL_FOOTPRINT.height * 16) / 16,
);
