// Where the beach, the grass and the paths end: smooth outlines drawn through the map's square tiles,
// so the coast curves and the paths wind. For every spot, how far (art pixels) it is inside each kind
// of ground (below 0: outside). Worked out once per island on a grid finer than the tiles; the tilemap
// shader (`groundShader`) cuts each kind of ground along its outline. An outline never strays far from
// its tiles (the middle of a tile always keeps its own ground), so you still walk where it looks like
// you can. Pure, but for the texture at the end.
import {
  ClampToEdgeWrapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
} from 'three';
import { createFractalNoise2D, type Noise2D } from '@/shared/engine/noise';
import { createRng, hashString } from '@/shared/engine/random';
import { isLakeSurface, isSeaTile, TileId } from '../core/world/tiles';
import type { World } from '../core/world/world';
import { spreadContour } from './contourDistance';
import { EDGE_REACH_PX } from './groundShader';
import type { GroundReach } from './tileLayers';

/** Samples along each side of a tile. */
export const GROUND_SAMPLES_PER_TILE = 4;
const TILE_PX = 16;
export const SAMPLE_PX = TILE_PX / GROUND_SAMPLES_PER_TILE;
/** How often the tiles' steps are smoothed (each time a little rounder). */
const SMOOTH_PASSES = 7;
/** How firmly a tile's middle keeps its own ground. */
const HOLD = 0.18;
/** The outlines wander a little of their own accord, in waves about this many tiles long. */
const WANDER = { strength: 0.5, scale: 0.34, octaves: 2, persistence: 0.5, lacunarity: 2 } as const;
/** Paths are worn a little narrower than their tiles. */
const PATH_NARROWS = 0.06;
/** Wherever grass comes down to the sea, this much sand shows along it (px). */
const SAND_LIP_PX = 4;

type Terrain = Pick<World, 'width' | 'height' | 'terrain'>;

/** How far (px) each sample is inside the ground in question; below 0 outside. Row by row from the top. */
export interface GroundFields {
  readonly width: number;
  readonly height: number;
  /** Everything that isn't the sea. */
  readonly land: Float32Array;
  /** The meadows. */
  readonly grass: Float32Array;
  /** Paths and the village square. */
  readonly path: Float32Array;
}

/** A tile's say in a kind of ground: part of it (1), not (-1), and whether its middle must stay so. */
interface TileSay {
  readonly value: number;
  /** `middle`: its middle keeps its ground; `all`: every bit of it does; `free`: it follows along. */
  readonly holds: 'middle' | 'all' | 'free';
}

/** Which way a sample lies from the middle of its tile, along one axis: -1, 0 (in the middle) or 1. */
function offMiddle(sample: number): -1 | 0 | 1 {
  const within = sample % GROUND_SAMPLES_PER_TILE;
  return within < 1 ? -1 : within > GROUND_SAMPLES_PER_TILE - 2 ? 1 : 0;
}

/** Each value becomes a little more like its neighbours' (1-2-1), along the rows, then the columns. */
function smooth(field: Float32Array, width: number, height: number): void {
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let before = field[row] ?? 0;
    for (let x = 0; x < width; x++) {
      const own = field[row + x] ?? 0;
      const after = field[row + Math.min(width - 1, x + 1)] ?? 0;
      field[row + x] = (before + 2 * own + after) / 4;
      before = own;
    }
  }
  const above = field.slice(0, width);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const next = Math.min(height - 1, y + 1) * width;
    for (let x = 0; x < width; x++) {
      const own = field[row + x] ?? 0;
      field[row + x] = ((above[x] ?? 0) + 2 * own + (field[next + x] ?? 0)) / 4;
      above[x] = own;
    }
  }
}

/** The smoothed outline of one kind of ground, as distances to it. */
function outline(
  world: Terrain,
  sayOf: (x: number, y: number) => TileSay,
  wander: Noise2D,
  narrower = 0,
): Float32Array {
  const n = GROUND_SAMPLES_PER_TILE;
  const [width, height] = [world.width * n, world.height * n];
  const field = new Float32Array(width * height);
  const held = new Int8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [tileX, tileY] = [Math.floor(x / n), Math.floor(y / n)];
      const { value, holds } = sayOf(tileX, tileY);
      const i = y * width + x;
      field[i] = value;
      const [dx, dy] = [offMiddle(x), offMiddle(y)];
      // (Towards a tile of the same ground it holds right up to it, so no path pinches off.)
      const held1 = dx === 0 || (dy === 0 && sayOf(tileX + dx, tileY).value === value);
      const held2 = dy === 0 || (dx === 0 && sayOf(tileX, tileY + dy).value === value);
      if (holds === 'all' || (holds === 'middle' && held1 && held2)) held[i] = Math.sign(value);
    }
  }
  const hold = (): void => {
    for (let i = 0; i < field.length; i++) {
      const sign = held[i] ?? 0;
      if (sign !== 0) field[i] = sign * Math.max(HOLD, sign * (field[i] ?? 0));
    }
  };
  for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
    smooth(field, width, height);
    hold();
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      field[i] = (field[i] ?? 0) + (wander(x / n, y / n) - 0.5) * WANDER.strength - narrower;
    }
  }
  hold();
  smooth(field, width, height);
  hold();
  return spreadContour(field, width, height, SAMPLE_PX);
}

const inside = (is: boolean): TileSay => ({ value: is ? 1 : -1, holds: 'middle' });

/**
 * `paved`: the village square's tiles, which keep their straight edges on the outside. `doors`: the
 * tiles doors stand on, which a path that leads to one runs right up to.
 */
export function groundFields(
  world: Terrain,
  paved: ReadonlySet<number> = new Set(),
  doors: ReadonlySet<number> = new Set(),
): GroundFields {
  const idAt = (x: number, y: number): number =>
    world.terrain[
      Math.min(world.height - 1, Math.max(0, y)) * world.width +
        Math.min(world.width - 1, Math.max(0, x))
    ] ?? 0;
  const wander = (name: string): Noise2D =>
    createFractalNoise2D(createRng(hashString(`ground-${name}`)).next, WANDER);

  const land = outline(world, (x, y) => inside(!isSeaTile(idAt(x, y))), wander('land'));

  /** A path lies on whatever there is more of around it, and so does a ledge. */
  const betweenGrounds = (x: number, y: number): TileSay => {
    let [grassy, sandy] = [0, 0];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const id = idAt(x + dx, y + dy);
        if (id === TileId.Grass) grassy += 1;
        else if (id === TileId.Sand || isLakeSurface(id)) sandy += 1;
      }
    }
    return { value: sandy > grassy ? -1 : 1, holds: sandy > 0 && grassy > 0 ? 'free' : 'middle' };
  };
  const meadow = outline(
    world,
    (x, y) => {
      const id = idAt(x, y);
      // (Under a ledge the meadow ends somewhere behind its rocks.)
      return id === TileId.Path || id === TileId.Cliff
        ? betweenGrounds(x, y)
        : inside(id === TileId.Grass);
    },
    wander('grass'),
  );
  const grass = meadow.map((px, i) => Math.min(px, (land[i] ?? 0) - SAND_LIP_PX));

  const besidePaving = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (paved.has((y + dy) * world.width + x + dx)) return true;
      }
    }
    return false;
  };
  const path = outline(
    world,
    (x, y) => {
      const atDoor = doors.has(y * world.width + x) && idAt(x, y + 1) === TileId.Path;
      if (idAt(x, y) === TileId.Path || atDoor) return inside(true);
      return paved.size > 0 && besidePaving(x, y) ? { value: -1, holds: 'all' } : inside(false);
    },
    wander('path'),
    PATH_NARROWS,
  );
  const n = GROUND_SAMPLES_PER_TILE;
  return { width: world.width * n, height: world.height * n, land, grass, path };
}

/** How far each kind of ground comes into a tile, its ragged edge (or the running water) counted. */
export function groundReach(fields: GroundFields, tileX: number, tileY: number): GroundReach {
  const n = GROUND_SAMPLES_PER_TILE;
  let [sea, grass, path, bare] = [-Infinity, -Infinity, -Infinity, -Infinity];
  // (One sample past the tile on every side: the shader blends between them.)
  for (let y = tileY * n - 1; y <= (tileY + 1) * n; y++) {
    for (let x = tileX * n - 1; x <= (tileX + 1) * n; x++) {
      if (x < 0 || y < 0 || x >= fields.width || y >= fields.height) continue;
      const i = y * fields.width + x;
      const ashore = fields.land[i] ?? 0;
      const grassy = Math.min(fields.grass[i] ?? 0, -(fields.path[i] ?? 0));
      sea = Math.max(sea, -ashore);
      grass = Math.max(grass, grassy);
      path = Math.max(path, fields.path[i] ?? 0);
      bare = Math.max(bare, Math.min(ashore, -(fields.grass[i] ?? 0)));
    }
  }
  return {
    sand: bare + EDGE_REACH_PX,
    sea: sea + EDGE_REACH_PX,
    grass: grass + EDGE_REACH_PX,
    path: path + EDGE_REACH_PX,
  };
}

/**
 * Land in red, grass in green, paths in blue, and in alpha how thickly a path is laid with flagstones
 * (`stones`: 0..1 per tile, see `stoneLanes`). Texture row 0 is the map's top row (the shader flips
 * world y to match). Caller disposes it.
 */
export function createGroundTexture(
  { width, height, land, grass, path }: GroundFields,
  stones: Float32Array,
): DataTexture {
  const data = new Uint16Array(width * height * 4);
  [land, grass, path].forEach((field, channel) =>
    field.forEach((px, i) => {
      data[i * 4 + channel] = DataUtils.toHalfFloat(px);
    }),
  );
  const n = GROUND_SAMPLES_PER_TILE;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = Math.floor(y / n) * (width / n) + Math.floor(x / n);
      data[(y * width + x) * 4 + 3] = DataUtils.toHalfFloat(stones[tile] ?? 0);
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
