import { describe, expect, it } from 'vitest';
import { tileIdForMapChar } from '../core/world/tiles';
import { groundDetailsAt } from './groundDetails';
import type { SpriteCatalog, TerrainView } from './tileLayers';

/** A terrain view from map-file characters (`,` grass, `=` path). */
function view(rows: readonly string[]): TerrainView {
  const width = rows[0]?.length ?? 0;
  const terrain = new Uint8Array(
    rows
      .join('')
      .split('')
      .map((c) => tileIdForMapChar(c) ?? 0),
  );
  return { width, height: rows.length, terrain };
}
const catalog: SpriteCatalog = { has: () => true, variantAt: (base) => `${base}.0` };

describe('groundDetailsAt', () => {
  it('wears a path towards each path tile beside it', () => {
    const t = view([',=,', '===', ',,,']);
    expect(groundDetailsAt(t, 1, 1, catalog)).toEqual([
      'path_wear_n',
      'path_wear_e',
      'path_wear_w',
    ]);
    expect(groundDetailsAt(t, 1, 0, catalog)).toEqual(['path_wear_s']);
  });

  it('a lone path tile gets a worn spot', () => {
    expect(groundDetailsAt(view([',,,', ',=,', ',,,']), 1, 1, catalog)).toEqual(['path_wear_c']);
  });

  it('scatters clover, flowers and dry spots over a meadow, in patches, the same every time', () => {
    const meadow = view(Array.from({ length: 40 }, () => ','.repeat(40)));
    const kinds = new Map<string, number>();
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        for (const key of groundDetailsAt(meadow, x, y, catalog)) {
          const kind = key.replace(/\.\d+$/, '');
          kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
        }
        expect(groundDetailsAt(meadow, x, y, catalog)).toEqual(
          groundDetailsAt(meadow, x, y, catalog),
        );
      }
    }
    for (const kind of ['tile_grass_clover', 'tile_grass_bloom', 'tile_grass_dry']) {
      expect(kinds.get(kind) ?? 0, kind).toBeGreaterThan(0);
    }
    // Most of the meadow stays plain grass.
    const detailed = [...kinds.values()].reduce((a, b) => a + b, 0);
    expect(detailed).toBeLessThan(40 * 40 * 0.3);
  });

  it('leaves other ground alone', () => {
    expect(groundDetailsAt(view(['...', '...', '...']), 1, 1, catalog)).toEqual([]);
  });
});
