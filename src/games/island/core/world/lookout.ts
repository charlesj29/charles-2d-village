// The lookout's measures, shared by its art and by the walk up its steps: a
// wooden deck on posts with steps straight up its front. Pixels are from the
// top left of its sprite (88×100; its 5×3 tiles are the bottom 48 rows, 4 px in).
import type { TilePoint } from '@/shared/engine/grid';

export const LOOKOUT_SPRITE = { width: 88, height: 100 } as const;
export const LOOKOUT_FOOTPRINT = { width: 5, height: 3 } as const;
/** The footprint starts this far in and down the sprite (what is above rises over the tiles behind). */
const FOOTPRINT_AT = { x: 4, y: 52 } as const;
/** Its deck and roof rise this many tiles over the tiles behind it (taps there count for it). */
export const LOOKOUT_RISES_TILES = Math.floor(FOOTPRINT_AT.y / 16);
/** The tile its steps come down to: the only one you can climb from. */
export const LOOKOUT_DOOR: TilePoint = { x: 2, y: 2 };
/** Where someone stands on the deck (the middle of their feet). */
const TOP = { x: LOOKOUT_SPRITE.width / 2, y: 59 } as const;

/** Where the sea is, seen from the lookout: the telescope points there. */
export type SeaSide = 'left' | 'up' | 'right';

/** Which way a lookout looks, by its kind (lookout_left, ...). */
export function seaSide(kind: string): SeaSide {
  return kind === 'lookout_left' ? 'left' : kind === 'lookout_right' ? 'right' : 'up';
}

/** The way up from where someone stands at the steps (map pixels): into line, then straight up. */
export function lookoutClimb(
  lookout: { readonly x: number; readonly y: number },
  from: { readonly x: number; readonly y: number },
  tileSizePx: number,
): { path: { x: number; y: number }[]; top: { x: number; y: number } } {
  const top = {
    x: lookout.x * tileSizePx - FOOTPRINT_AT.x + TOP.x,
    y: lookout.y * tileSizePx - FOOTPRINT_AT.y + TOP.y,
  };
  return { path: [{ x: from.x, y: from.y }, { x: top.x, y: from.y }, top], top };
}
