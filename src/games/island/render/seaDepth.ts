// How deep the sea is, for its colours and waves: how far each spot is from the nearest shore. Worked
// out once per island on a grid finer than the tiles, then softened, so the bands of colour and the
// waves follow the coast in curves instead of the tiles' steps. Pure, but for the texture at the end.
import {
  ClampToEdgeWrapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  RedFormat,
} from 'three';
import type { World } from '../core/world/world';
import { isSeaTile } from '../core/world/tiles';

/** Samples along each side of a tile. */
export const SEA_SAMPLES_PER_TILE = 2;
/** How far the softening reaches (samples to each side), and how often it is done. */
const SOFTEN_REACH = 2;
const SOFTEN_PASSES = 2;
const FAR = 1e9;

type Terrain = Pick<World, 'width' | 'height' | 'terrain'>;

export interface SeaDepth {
  readonly width: number;
  readonly height: number;
  /** Tiles to the nearest shore, per sample (0 on land), row by row from the map's top. */
  readonly tiles: Float32Array;
}

/**
 * One line of the exact distance transform (Felzenszwalb and Huttenlocher): `line` holds squared
 * distances found so far and gets the smallest `line[j] + (i - j)²` for every i.
 */
function spreadLine(line: Float64Array): void {
  const n = line.length;
  const from = line.slice();
  const middle = new Int32Array(n);
  const start = new Float64Array(n + 1);
  let k = 0;
  start[0] = -Infinity;
  start[1] = Infinity;
  const meet = (a: number, b: number): number =>
    ((from[a] ?? 0) + a * a - ((from[b] ?? 0) + b * b)) / (2 * a - 2 * b);
  for (let i = 1; i < n; i++) {
    let s = meet(i, middle[k] ?? 0);
    while (s <= (start[k] ?? 0)) {
      k -= 1;
      s = meet(i, middle[k] ?? 0);
    }
    k += 1;
    middle[k] = i;
    start[k] = s;
    start[k + 1] = Infinity;
  }
  k = 0;
  for (let i = 0; i < n; i++) {
    while ((start[k + 1] ?? Infinity) < i) k += 1;
    const j = middle[k] ?? 0;
    line[i] = (i - j) ** 2 + (from[j] ?? 0);
  }
}

/** Runs `change` over every row (or column) of a grid. */
function alongLines(
  grid: Float64Array,
  width: number,
  height: number,
  rows: boolean,
  change: (line: Float64Array) => void,
): void {
  const [lines, length] = rows ? [height, width] : [width, height];
  const line = new Float64Array(length);
  for (let l = 0; l < lines; l++) {
    const at = (i: number): number => (rows ? l * width + i : i * width + l);
    for (let i = 0; i < length; i++) line[i] = grid[at(i)] ?? 0;
    change(line);
    for (let i = 0; i < length; i++) grid[at(i)] = line[i] ?? 0;
  }
}

/** Each value becomes the mean of those around it (the edge's values carry on past the edge). */
function softenLine(line: Float64Array): void {
  const from = line.slice();
  const last = from.length - 1;
  for (let i = 0; i <= last; i++) {
    let sum = 0;
    for (let d = -SOFTEN_REACH; d <= SOFTEN_REACH; d++) {
      sum += from[Math.min(last, Math.max(0, i + d))] ?? 0;
    }
    line[i] = sum / (2 * SOFTEN_REACH + 1);
  }
}

export function seaDepth(world: Terrain): SeaDepth {
  const width = world.width * SEA_SAMPLES_PER_TILE;
  const height = world.height * SEA_SAMPLES_PER_TILE;
  const grid = new Float64Array(width * height);
  for (let i = 0; i < grid.length; i++) {
    const x = Math.floor((i % width) / SEA_SAMPLES_PER_TILE);
    const y = Math.floor(Math.floor(i / width) / SEA_SAMPLES_PER_TILE);
    grid[i] = isSeaTile(world.terrain[y * world.width + x] ?? 0) ? FAR : 0;
  }
  for (const rows of [true, false]) alongLines(grid, width, height, rows, spreadLine);
  for (let i = 0; i < grid.length; i++) grid[i] = Math.sqrt(grid[i] ?? 0) / SEA_SAMPLES_PER_TILE;
  for (let pass = 0; pass < SOFTEN_PASSES; pass++) {
    for (const rows of [true, false]) alongLines(grid, width, height, rows, softenLine);
  }
  return { width, height, tiles: Float32Array.from(grid) };
}

/** Texture row 0 is the map's top row (the shader flips world y to match). Caller disposes it. */
export function createSeaDepthTexture(world: Terrain): DataTexture {
  const { width, height, tiles } = seaDepth(world);
  const data = Uint16Array.from(tiles, (value) => DataUtils.toHalfFloat(Math.min(value, 1000)));
  const texture = new DataTexture(data, width, height, RedFormat, HalfFloatType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  // (One number per sample: rows needn't be padded.)
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
