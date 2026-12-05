// Where a room's windows are: the upper back wall's window variant (see `tileLayers`). Pure.
import { TileId } from '../core/world/tiles';
import type { World } from '../core/world/world';

/** Each window in a room's back wall (the upper wall's window variant), as its tile. */
export function windowTiles(
  world: World,
  isWindow: (x: number, y: number) => boolean,
): { x: number; y: number }[] {
  const at = (x: number, y: number): number | undefined =>
    x >= 0 && y >= 0 && x < world.width && y < world.height
      ? world.terrain[y * world.width + x]
      : undefined;
  const windows: { x: number; y: number }[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const upperWall =
        at(x, y) === TileId.Wall &&
        at(x, y + 1) === TileId.Wall &&
        at(x, y + 2) !== TileId.Wall &&
        at(x, y + 2) !== undefined;
      if (upperWall && isWindow(x, y)) windows.push({ x, y });
    }
  }
  return windows;
}
