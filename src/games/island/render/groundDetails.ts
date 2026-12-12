// What lies on the ground over a tile (after its edges): the trodden line along a path
// (towards each neighbouring path tile, or just a worn spot where none leads on), and in
// the grass clover and wildflowers in patches, here and there a dry spot. Along the water:
// shells and driftwood on the beach (a starfish on the wet sand by the sea), reeds on the
// banks of the lake and the brook, lily pads on the lake. Patches come from coarse cells of
// the map, so details cluster as they would in a meadow or a reed bed. Pure.
import { isInBounds, toIndex } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import {
  grassDetailKey,
  PATH_ARMS,
  PATH_WEAR_CENTRE,
  pathWearKey,
  type GrassDetail,
} from '../assets/paintGround';
import {
  LILY_PAD_KEY,
  reedsKey,
  sandDetailKey,
  WATER_SIDES,
  type SandDetail,
  type WaterSide,
} from '../assets/paintShore';
import { KERB_SIDES, squareKerbKey } from '../assets/paintSquare';
import { TileId } from '../core/world/tiles';
import type { SpriteCatalog, SquarePaving, TerrainView } from './tileLayers';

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
/** Out of 1000: beach tiles with shells, with driftwood, and (beside the sea) with a starfish. */
const BEACH = { shell: 40, drift: 12, star: 30 } as const;
const BEACH_SEED = 0x5ea1;
/** Reed beds: cells this many tiles across; out of 100, cells with reeds and bank tiles in one that have them. */
const REED_CELL = 3;
const REED_CELLS = 55;
const IN_REED_BED = 70;
const REED_SEED = 0x2eed;
/** Lily pads: out of 100, cells with pads and open-water tiles in one that have them. */
const LILY_CELLS = 45;
const IN_LILY_BED = 35;
const LILY_SEED = 0x1117;
/** The dock is where people fish and moor: no reeds or pads within this many tiles of it. */
const DOCK_CLEARANCE = 2;

/** The brook's running water, by tile index (it is objects, not terrain). */
export type BrookTiles = ReadonlySet<number>;

const terrainAt = (view: TerrainView, x: number, y: number): number | undefined =>
  isInBounds(view, x, y) ? view.terrain[toIndex(view, x, y)] : undefined;
const isPath = (view: TerrainView, x: number, y: number): boolean =>
  terrainAt(view, x, y) === TileId.Path;
const isLake = (id: number | undefined): boolean =>
  id === TileId.LakeWater || id === TileId.LakeShallow;
const isSea = (id: number | undefined): boolean =>
  id === TileId.ShallowSea || id === TileId.DeepSea;

function nearDock(view: TerrainView, x: number, y: number): boolean {
  for (let dy = -DOCK_CLEARANCE; dy <= DOCK_CLEARANCE; dy++) {
    for (let dx = -DOCK_CLEARANCE; dx <= DOCK_CLEARANCE; dx++) {
      if (terrainAt(view, x + dx, y + dy) === TileId.Dock) return true;
    }
  }
  return false;
}

function grassDetail(x: number, y: number): GrassDetail | null {
  const cell = hashCoords(Math.floor(x / CELL), Math.floor(y / CELL), PATCH_SEED) % 100;
  const tile = hashCoords(x, y, TILE_SEED);
  if (cell < CLOVER_CELLS && tile % 100 < IN_PATCH) return 'clover';
  if (cell >= CLOVER_CELLS && cell < BLOOM_CELLS && tile % 100 < IN_PATCH) return 'bloom';
  if (tile % 1000 < DRY_TILES) return 'dry';
  return null;
}

function sandDetail(view: TerrainView, x: number, y: number): SandDetail | null {
  const roll = hashCoords(x, y, BEACH_SEED) % 1000;
  const bySea = WATER_SIDES.some((side) =>
    isSea(terrainAt(view, x + STEPS[side][0], y + STEPS[side][1])),
  );
  if (bySea && roll < BEACH.star) return 'star';
  if (roll >= BEACH.star && roll < BEACH.star + BEACH.shell) return 'shell';
  if (roll >= BEACH.star + BEACH.shell && roll < BEACH.star + BEACH.shell + BEACH.drift) {
    return 'drift';
  }
  return null;
}

/** The first side of a bank tile with the lake or the brook beside it, if its reed bed has reeds. */
function reedSide(
  view: TerrainView,
  x: number,
  y: number,
  brook: BrookTiles | undefined,
): WaterSide | null {
  const cell = hashCoords(Math.floor(x / REED_CELL), Math.floor(y / REED_CELL), REED_SEED) % 100;
  if (cell >= REED_CELLS || hashCoords(x, y, REED_SEED) % 100 >= IN_REED_BED) return null;
  if (brook?.has(toIndex(view, x, y))) return null;
  const side = WATER_SIDES.find((s) => {
    const [nx, ny] = [x + STEPS[s][0], y + STEPS[s][1]];
    if (isLake(terrainAt(view, nx, ny))) return true;
    return isInBounds(view, nx, ny) && (brook?.has(toIndex(view, nx, ny)) ?? false);
  });
  if (!side || nearDock(view, x, y)) return null;
  return side;
}

/** Pads float on the lake's open water (its shallow edge freezes in winter). */
function hasLilyPads(view: TerrainView, x: number, y: number): boolean {
  const cell = hashCoords(Math.floor(x / REED_CELL), Math.floor(y / REED_CELL), LILY_SEED) % 100;
  if (cell >= LILY_CELLS || hashCoords(x, y, LILY_SEED) % 100 >= IN_LILY_BED) return false;
  return !nearDock(view, x, y);
}

export function groundDetailsAt(
  view: TerrainView,
  x: number,
  y: number,
  sprites: SpriteCatalog,
  brook?: BrookTiles,
  square?: SquarePaving,
): string[] {
  const id = terrainAt(view, x, y);
  if (square?.has(toIndex(view, x, y))) {
    // Cobbles don't wear; a kerb finishes them where a sandy path comes in.
    return KERB_SIDES.filter((side) => {
      const [nx, ny] = [x + STEPS[side][0], y + STEPS[side][1]];
      return isPath(view, nx, ny) && !square.has(toIndex(view, nx, ny));
    }).map(squareKerbKey);
  }
  const variant = (key: string): string[] =>
    sprites.has(key) ? [sprites.variantAt(key, x, y)] : [];
  if (id === TileId.Path) {
    const arms = PATH_ARMS.filter((arm) => isPath(view, x + STEPS[arm][0], y + STEPS[arm][1]));
    const keys = arms.length > 0 ? arms.map(pathWearKey) : [PATH_WEAR_CENTRE];
    return keys.filter((key) => sprites.has(key));
  }
  if (id === TileId.LakeWater) return hasLilyPads(view, x, y) ? variant(LILY_PAD_KEY) : [];
  if (id !== TileId.Grass && id !== TileId.Sand) return [];
  const side = reedSide(view, x, y, brook);
  if (side) return variant(reedsKey(side));
  if (id === TileId.Sand) {
    const detail = sandDetail(view, x, y);
    return detail ? variant(sandDetailKey(detail)) : [];
  }
  const detail = grassDetail(x, y);
  return detail ? variant(grassDetailKey(detail)) : [];
}
