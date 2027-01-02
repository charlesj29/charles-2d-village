// Decides which sprites make up each map tile, bottom to top: water, sand, a path, grass, each where
// its smooth outline (`groundFields`) comes into the tile, then any top sprite (a ledge's rocks, dock planks).
// Pure: no Three.js, so the rules are unit-tested.
import { isInBounds, toIndex, type GridSize } from '@/shared/engine/grid';
import { cliffPieceKey, type CliffSide } from '../assets/paintCliff';
import { WALL_PIECES } from '../assets/paintInterior';
import { wallPieces } from '../assets/paintRoomWalls';
import {
  getTileDefinition,
  isLakeSurface,
  isLandTile,
  isSeaTile,
  TileId,
} from '../core/world/tiles';
import type { WallStyle } from '../core/world/wallStyle';
import { GROUND_PART } from './groundShader';
import { LAKE_PART } from './lakeShader';
import { SEA_PART } from './seaShader';

export interface TerrainView extends GridSize {
  readonly terrain: Uint8Array;
  /** Indoors: what the back wall is made of. */
  readonly walls?: WallStyle;
}

/** What the tilemap needs from the atlas. */
export interface SpriteCatalog {
  has: (key: string) => boolean;
  /** Variant key for a base sprite at a tile (stable per tile). */
  variantAt: (base: string, x: number, y: number) => string;
}

/** The village square's cobbles: the sprite for each paved tile, by tile index. */
export type SquarePaving = ReadonlyMap<number, string>;

function tileIdAt(view: TerrainView, x: number, y: number): number | undefined {
  return isInBounds(view, x, y) ? view.terrain[toIndex(view, x, y)] : undefined;
}

/** Dock boards run across the dock: horizontal runs (land or planks east/west) use the rotated sprite. */
function dockSpriteKey(view: TerrainView, x: number, y: number): string {
  const runsEastWest = [-1, 1].some((dx) => {
    const id = tileIdAt(view, x + dx, y);
    return id !== undefined && (id === TileId.Dock || isLandTile(id));
  });
  return runsEastWest ? 'tile_dock_h' : 'tile_dock_v';
}

function cliffSideAt(view: TerrainView, x: number, y: number): CliffSide {
  return tileIdAt(view, x, y) === TileId.Cliff ? 'ledge' : 'open';
}

/**
 * Walls show their face only where you can see it: just above the floor is
 * the lower wall (panelling), above that the upper wall (wallpaper, windows);
 * everywhere else the dark top of the wall.
 */
function wallSpriteKey(view: TerrainView, x: number, y: number): string {
  const below = tileIdAt(view, x, y + 1);
  const twoBelow = tileIdAt(view, x, y + 2);
  const isFloor = (id: number | undefined): boolean => id !== undefined && id !== TileId.Wall;
  if (isFloor(below)) return wallPieces(view.walls).lower;
  if (below === TileId.Wall && isFloor(twoBelow)) return wallPieces(view.walls).upper;
  return WALL_PIECES.top;
}

/** A ledge run's ends round off. */
function cliffSpriteKey(view: TerrainView, x: number, y: number): string {
  return cliffPieceKey(cliffSideAt(view, x - 1, y), cliffSideAt(view, x + 1, y));
}

/** One sprite of a tile, and what it is to the shader (`GROUND_PART`, `SEA_PART`, `LAKE_PART`). */
export interface TileLayer {
  readonly key: string;
  readonly part: number;
}

/** How far (px) each kind of ground comes into a tile, at most: 0 or less, it doesn't reach it. */
export interface GroundReach {
  readonly sand: number;
  readonly path: number;
  readonly grass: number;
  /** ...and the sea. */
  readonly sea: number;
}

const waterPart = (id: number): number =>
  isSeaTile(id) ? SEA_PART.water : id === TileId.LakeWater ? LAKE_PART.middle : LAKE_PART.shallows;

/** Ground that is drawn along its outlines (not anything indoors). */
function isOpenGround(id: number): boolean {
  return isSeaTile(id) || isLakeSurface(id) || GROUND_TILES.has(id);
}
const GROUND_TILES: ReadonlySet<number> = new Set([
  TileId.Sand,
  TileId.Grass,
  TileId.Path,
  TileId.Cliff,
]);

export function tileLayersAt(
  view: TerrainView,
  x: number,
  y: number,
  sprites: SpriteCatalog,
  reach: GroundReach,
  square?: SquarePaving,
): TileLayer[] {
  const id = tileIdAt(view, x, y) ?? TileId.DeepSea;
  const layer = (base: string, part: number): TileLayer => ({
    key: sprites.variantAt(base, x, y),
    part,
  });
  const spriteOf = (tile: number): string => getTileDefinition(tile).spriteKey;
  if (!isOpenGround(id)) {
    const key = id === TileId.Wall ? wallSpriteKey(view, x, y) : spriteOf(id);
    return [layer(key, SEA_PART.none)];
  }

  const layers: TileLayer[] = [];
  const isLake = isLakeSurface(id);
  if (isSeaTile(id)) layers.push(layer(spriteOf(id), SEA_PART.water));
  else if (!isLake && reach.sea > 0)
    layers.push(layer(spriteOf(TileId.ShallowSea), SEA_PART.water));
  // (Sand lies under everything, so there is no gap where an outline leaves its tile.)
  if (id === TileId.Sand || id === TileId.Cliff || isLake || reach.sand > 0) {
    layers.push(layer(spriteOf(TileId.Sand), GROUND_PART.sand));
  }
  if (isLake) {
    const water = id === TileId.Dock ? TileId.LakeShallow : id;
    layers.push(layer(spriteOf(water), waterPart(water)));
  }
  const cobbles = square?.get(toIndex(view, x, y));
  if (cobbles !== undefined) layers.push(layer(cobbles, GROUND_PART.paving));
  else if (reach.path > 0) layers.push(layer(spriteOf(TileId.Path), GROUND_PART.path));
  if (reach.grass > 0) layers.push(layer(spriteOf(TileId.Grass), GROUND_PART.grass));
  if (id === TileId.Cliff) layers.push(layer(cliffSpriteKey(view, x, y), SEA_PART.none));
  if (id === TileId.Dock) layers.push(layer(dockSpriteKey(view, x, y), SEA_PART.none));
  return layers;
}
