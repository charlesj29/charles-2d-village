import { TileId } from './tiles';
import type { World } from './world';

/** Snow lies here in winter (the grass; the paths are trodden slush, the beach frost): it takes prints. */
export function takesPrints(world: World, x: number, y: number, tileSizePx: number): boolean {
  const tx = Math.floor(x / tileSizePx);
  const ty = Math.floor(y / tileSizePx);
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return false;
  return world.terrain[ty * world.width + tx] === TileId.Grass;
}
