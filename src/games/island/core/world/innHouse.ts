// The village inn from outside, shared by its registry entry and its sprite.

export const INN_FOOTPRINT = { width: 6, height: 3 } as const;
/** Its door, in the bottom row, left of the middle (the big window is on its right). */
export const INN_DOOR_TILE = { x: 2, y: 2 } as const;
/** Two floors and a steep roof: its picture rises this many tiles above its footprint. */
export const INN_RISES_TILES = 4;
