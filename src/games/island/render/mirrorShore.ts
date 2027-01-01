// Where the lake's mirror picks things up: for every spot, how far down the map its water begins (things on
// the bank are reflected from there), and on the water, how far up its bank is. Pure, but for the texture.
import { ClampToEdgeWrapping, DataTexture, FloatType, NearestFilter, RGFormat } from 'three';
import type { World } from '../core/world/world';
import { isLakeTile } from '../core/world/tiles';
import { depthAt } from './openLake';
import { lakeDepth } from './seaDepth';

/** One sample for this many map pixels, both ways. */
const PX_PER_SAMPLE = 2;
/** Stands for "no water below". */
export const NO_WATER = 9999;

/** A piece of the map, in map pixels from its corner. */
export interface MirrorArea {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface MirrorShore {
  readonly columns: number;
  readonly rows: number;
  /** Map pixels down to the lake (0 on it, `NO_WATER` without one), and on it, up to its bank. */
  readonly down: Float32Array;
  readonly up: Float32Array;
}

type Terrain = Pick<World, 'width' | 'height' | 'terrain'>;

/** The lake, with `reachPx` of the land above it; null on an island without one. */
export function mirrorArea(world: Terrain, tileSizePx: number, reachPx: number): MirrorArea | null {
  let [left, top, right, bottom] = [world.width, world.height, -1, -1];
  for (let i = 0; i < world.terrain.length; i++) {
    if (!isLakeTile(world.terrain[i] ?? 0)) continue;
    const [x, y] = [i % world.width, Math.floor(i / world.width)];
    [left, right] = [Math.min(left, x), Math.max(right, x)];
    [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
  }
  if (right < 0) return null;
  const from = Math.max(0, top * tileSizePx - reachPx);
  return {
    left: left * tileSizePx,
    top: from,
    width: (right + 1 - left) * tileSizePx,
    height: (bottom + 1) * tileSizePx - from,
  };
}

/** `shoreTiles`: how deep (in tiles) the water starts to show, as the lake's shader has it. */
export function mirrorShore(
  world: Terrain,
  area: MirrorArea,
  tileSizePx: number,
  shoreTiles: number,
): MirrorShore {
  const columns = Math.ceil(area.width / PX_PER_SAMPLE);
  const rows = Math.ceil(area.height / PX_PER_SAMPLE);
  const depth = lakeDepth(world, new Set());
  const down = new Float32Array(columns * rows);
  const up = new Float32Array(columns * rows);
  for (let column = 0; column < columns; column++) {
    const x = (area.left + (column + 0.5) * PX_PER_SAMPLE) / tileSizePx;
    const wet = (row: number): boolean =>
      depthAt(depth, x, (area.top + (row + 0.5) * PX_PER_SAMPLE) / tileSizePx) > shoreTiles;
    let sinceBank = 0;
    for (let row = 0; row < rows; row++) {
      sinceBank = wet(row) ? sinceBank + PX_PER_SAMPLE : 0;
      up[row * columns + column] = sinceBank;
    }
    let toWater = NO_WATER;
    for (let row = rows - 1; row >= 0; row--) {
      const i = row * columns + column;
      toWater = (up[i] ?? 0) > 0 ? 0 : Math.min(NO_WATER, toWater + PX_PER_SAMPLE);
      down[i] = toWater;
    }
  }
  return { columns, rows, down, up };
}

/** Down in red, up in green; row 0 is the area's top. Caller disposes it. */
export function createMirrorShoreTexture({ columns, rows, down, up }: MirrorShore): DataTexture {
  const data = new Float32Array(columns * rows * 2);
  for (let i = 0; i < columns * rows; i++) {
    data[i * 2] = down[i] ?? NO_WATER;
    data[i * 2 + 1] = up[i] ?? 0;
  }
  const texture = new DataTexture(data, columns, rows, RGFormat, FloatType);
  // (Whole floats can't be smoothed on every phone, and needn't be.)
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
