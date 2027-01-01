// Where the lake shows water: its beach reaches over the outer pixels of its tiles (`lakeShader`), so
// what floats, shines or scratches on it must keep to the open part. Pure.
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import { perWorld } from './perWorld';
import { lakeDepth, SEA_SAMPLES_PER_TILE, type SeaDepth } from './seaDepth';

/** The waterline wanders this far (tiles) either side of its depth, its foam included. */
const WANDERS_TILES = 0.2;

/** The lake's depths without the brook's mouth (several things ask for them). */
export const openLakeDepth = perWorld((world: Pick<World, 'width' | 'height' | 'terrain'>) =>
  lakeDepth(world, new Set()),
);

/** Tiles to the shore at a point (in tiles from the map's corner), between the samples as the shader reads it. */
export function depthAt(depth: SeaDepth, x: number, y: number): number {
  const [sx, sy] = [x * SEA_SAMPLES_PER_TILE - 0.5, y * SEA_SAMPLES_PER_TILE - 0.5];
  const [x0, y0] = [Math.floor(sx), Math.floor(sy)];
  const [fx, fy] = [sx - x0, sy - y0];
  const read = (dx: number, dy: number): number =>
    depth.tiles[(y0 + dy) * depth.width + x0 + dx] ?? 0;
  const above = read(0, 0) * (1 - fx) + read(1, 0) * fx;
  const below = read(0, 1) * (1 - fx) + read(1, 1) * fx;
  return above * (1 - fy) + below * fy;
}

/** Whether a map pixel is on the lake's open water (or its ice), clear of the beach round it. */
export function openLake(
  world: Pick<World, 'width' | 'height' | 'terrain'>,
  tileSizePx: number,
): (x: number, y: number) => boolean {
  const depth = openLakeDepth(world);
  const from = ISLAND_CONFIG.render.lake.shoreTiles + WANDERS_TILES;
  return (x, y) => depthAt(depth, x / tileSizePx, y / tileSizePx) > from;
}
