import { describe, expect, it } from 'vitest';
import { tileIdForMapChar } from '../core/world/tiles';
import { GROUND_PART } from './groundShader';
import { LAKE_PART } from './lakeShader';
import { SEA_PART } from './seaShader';
import { tileLayersAt, type GroundReach, type SpriteCatalog, type TerrainView } from './tileLayers';

/** Builds a terrain view from map-file characters (`.` sand, `-` shallow sea, `,` grass, ...). */
function view(rows: readonly string[]): TerrainView {
  const width = rows[0]?.length ?? 0;
  const terrain = new Uint8Array(
    rows
      .join('')
      .split('')
      .map((char) => tileIdForMapChar(char) ?? 0),
  );
  return { width, height: rows.length, terrain };
}

const catalog: SpriteCatalog = { has: () => true, variantAt: (base) => base };
const NOTHING: GroundReach = { sand: -1, path: -1, grass: -1, sea: -1 };
const keysAt = (
  rows: readonly string[],
  x: number,
  y: number,
  reach: Partial<GroundReach> = {},
  square?: ReadonlyMap<number, string>,
): string[] =>
  tileLayersAt(view(rows), x, y, catalog, { ...NOTHING, ...reach }, square).map(({ key }) => key);

describe('tileLayersAt', () => {
  const meadow = [',,,', ',,,', ',,,'];

  it('draws one sprite where only one kind of ground comes in', () => {
    expect(keysAt(meadow, 1, 1, { grass: 9 })).toEqual(['tile_grass']);
    expect(keysAt(['---', '---', '---'], 1, 1, { sea: 9 })).toEqual(['tile_shallow_sea']);
    expect(keysAt(['~~~', '~~~', '~~~'], 1, 1, { sea: 9 })).toEqual(['tile_deep_sea']);
  });

  it('lays the sea, the sand, a path and the grass over one another, in that order', () => {
    const all = { sea: 3, sand: 3, path: 3, grass: 3 };
    for (const middle of ['.', ',', '=']) {
      expect(keysAt([',,,', `,${middle},`, '---'], 1, 1, all), middle).toEqual([
        'tile_shallow_sea',
        'tile_sand',
        'tile_path',
        'tile_grass',
      ]);
    }
  });

  it('tells the shader what each sprite is', () => {
    const layers = tileLayersAt(view(['...', '.,.', '---']), 1, 1, catalog, {
      sea: 1,
      sand: 1,
      path: 1,
      grass: 1,
    });
    expect(layers.map(({ part }) => part)).toEqual([
      SEA_PART.water,
      GROUND_PART.sand,
      GROUND_PART.path,
      GROUND_PART.grass,
    ]);
  });

  it('always has sand under the lake, whose own shoreline curves inside its tiles', () => {
    const lake = tileLayersAt(view(['lll', 'lLl', 'lll']), 1, 1, catalog, NOTHING);
    expect(lake).toEqual([
      { key: 'tile_sand', part: GROUND_PART.sand },
      { key: 'tile_lake_water', part: LAKE_PART.middle },
    ]);
  });

  it('paves the square with its cobbles instead of a path', () => {
    const square = new Map([[4, 'square_0_0']]);
    expect(keysAt([',=,', ',=,', ',,,'], 1, 1, { path: 9 }, square)).toEqual(['square_0_0']);
  });

  it('stands a ledge on the ground under it, its pieces picked by what is beside them', () => {
    const rows = [',,,,,', ',^^^,', '.....'];
    const ground = ['tile_sand', 'tile_grass'];
    expect(keysAt(rows, 1, 1, { grass: 9 })).toEqual([...ground, 'tile_cliff_oc']);
    expect(keysAt(rows, 2, 1, { grass: 9 })).toEqual([...ground, 'tile_cliff']);
    expect(keysAt(rows, 3, 1, { grass: 9 })).toEqual([...ground, 'tile_cliff_co']);
    expect(keysAt([',,,', ',^,', '...'], 1, 1)).toEqual(['tile_sand', 'tile_cliff_oo']);
  });

  it('draws the dock over the lake, boards across the run direction', () => {
    const northSouth = keysAt(['l.l', 'l#l', 'l#l'], 1, 1);
    expect(northSouth).toEqual(['tile_sand', 'tile_lake_shallow', 'tile_dock_v']);
    expect(keysAt(['lll', '.##', 'lll'], 1, 1).at(-1)).toBe('tile_dock_h');
  });
});
