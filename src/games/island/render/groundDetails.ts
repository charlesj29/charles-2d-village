// What lies on the ground over a tile (after its edges): the trodden line along a path
// (towards each neighbouring path tile, or just a worn spot where none leads on), and in
// the grass clover and wildflowers in patches, here and there a dry spot. Patches come
// from coarse cells of the map, so details cluster as they would in a meadow. Pure.
import { isInBounds, toIndex } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import {
  grassDetailKey,
  PATH_ARMS,
  PATH_WEAR_CENTRE,
  pathWearKey,
  type GrassDetail,
} from '../assets/paintGround';
import { TileId } from '../core/world/tiles';
import type { SpriteCatalog, TerrainView } from './tileLayers';

const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
/** Patches are decided per cell of this many tiles across. */
const CELL = 4;
const PATCH_SEED = 0x9a55;
const TILE_SEED = 0x7e1d;
/** Out of 100: cells that are clover patches, then flower patches; tiles within a patch that show it. */
const CLOVER_CELLS = 14;
const BLOOM_CELLS = 24;
const IN_PATCH = 55;
/** Out of 1000: grass tiles anywhere with a dry spot. */
const DRY_TILES = 25;

const isPath = (view: TerrainView, x: number, y: number): boolean =>
  isInBounds(view, x, y) && view.terrain[toIndex(view, x, y)] === TileId.Path;

export function groundDetailsAt(
  view: TerrainView,
  x: number,
  y: number,
  sprites: SpriteCatalog,
): string[] {
  const id = isInBounds(view, x, y) ? view.terrain[toIndex(view, x, y)] : undefined;
  if (id === TileId.Path) {
    const arms = PATH_ARMS.filter((arm) => isPath(view, x + STEPS[arm][0], y + STEPS[arm][1]));
    const keys = arms.length > 0 ? arms.map(pathWearKey) : [PATH_WEAR_CENTRE];
    return keys.filter((key) => sprites.has(key));
  }
  if (id !== TileId.Grass) return [];
  const cell = hashCoords(Math.floor(x / CELL), Math.floor(y / CELL), PATCH_SEED) % 100;
  const tile = hashCoords(x, y, TILE_SEED);
  let detail: GrassDetail | null = null;
  if (cell < CLOVER_CELLS && tile % 100 < IN_PATCH) detail = 'clover';
  else if (cell >= CLOVER_CELLS && cell < BLOOM_CELLS && tile % 100 < IN_PATCH) detail = 'bloom';
  else if (tile % 1000 < DRY_TILES) detail = 'dry';
  if (!detail) return [];
  const key = grassDetailKey(detail);
  return sprites.has(key) ? [sprites.variantAt(key, x, y)] : [];
}
