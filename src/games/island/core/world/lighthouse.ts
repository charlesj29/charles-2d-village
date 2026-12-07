// The lighthouse's measures, shared by its art, its placement and the way in: a white and red
// tower on a stone plinth, 3 tiles wide. Its 3×2 tiles are the bottom 32 rows of the sprite; the
// tower rises over the tiles behind it. At night its door opens: you step inside and climb to
// the lamp room, and the view becomes the sea from up there.
import type { TilePoint } from '@/shared/engine/grid';

export const LIGHTHOUSE_SPRITE = { width: 48, height: 94 } as const;
export const LIGHTHOUSE_FOOTPRINT = { width: 3, height: 2 } as const;
/** The door is in the middle of its bottom row. */
export const LIGHTHOUSE_DOOR: TilePoint = { x: 1, y: 1 };
/** How many tiles above its footprint the tower rises (kept clear of anything standing). */
export const LIGHTHOUSE_RISES_TILES = 4;
/** Map px inside the doorway, above the footprint's bottom edge: where you go in. */
const IN_THE_DOORWAY_PX = 3;

/** The way in from where someone stands at the door (map pixels): into line, then up into it. */
export function lighthouseClimb(
  lighthouse: { readonly x: number; readonly y: number },
  from: { readonly x: number; readonly y: number },
  tileSizePx: number,
): { path: { x: number; y: number }[]; top: { x: number; y: number } } {
  const top = {
    x: (lighthouse.x + LIGHTHOUSE_DOOR.x + 0.5) * tileSizePx,
    y: (lighthouse.y + LIGHTHOUSE_FOOTPRINT.height) * tileSizePx - IN_THE_DOORWAY_PX,
  };
  return { path: [{ x: from.x, y: from.y }, { x: top.x, y: from.y }, top], top };
}
