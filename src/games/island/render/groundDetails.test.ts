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

  it('cobbles never wear; they get a kerb where a sandy path comes in', () => {
    const t = view([',=,', '===', ',,,']);
    const square = new Map([
      [4, 'square_0_0'],
      [5, 'square_1_0'],
    ]);
    expect(groundDetailsAt(t, 1, 1, catalog, undefined, square)).toEqual([
      'square_kerb_n',
      'square_kerb_w',
    ]);
    expect(groundDetailsAt(t, 2, 1, catalog, undefined, square)).toEqual([]);
    expect(groundDetailsAt(t, 1, 0, catalog, undefined, square)).toEqual(['path_wear_s']);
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
    expect(groundDetailsAt(view(['^^^', '^^^', '^^^']), 1, 1, catalog)).toEqual([]);
    expect(groundDetailsAt(view(['---', '---', '---']), 1, 1, catalog)).toEqual([]);
  });
});

/** Every detail in a map, by kind (variant numbers dropped), with where each lies. */
function detailsIn(t: TerrainView, brook?: ReadonlySet<number>): Map<string, [number, number][]> {
  const kinds = new Map<string, [number, number][]>();
  for (let y = 0; y < t.height; y++) {
    for (let x = 0; x < t.width; x++) {
      for (const key of groundDetailsAt(t, x, y, catalog, brook)) {
        const kind = key.replace(/\.\d+$/, '');
        kinds.set(kind, [...(kinds.get(kind) ?? []), [x, y]]);
      }
    }
  }
  return kinds;
}

describe('details by the water', () => {
  const SIZE = 48;
  /** A beach: sea along the top, then a wide band of sand. */
  const beach = view(
    Array.from({ length: SIZE }, (_, y) => (y < 2 ? '-' : y < 30 ? '.' : ',').repeat(SIZE)),
  );

  it('washes up shells and driftwood on the beach, starfish only beside the sea, sparsely', () => {
    const kinds = detailsIn(beach);
    for (const kind of ['tile_sand_shell', 'tile_sand_drift']) {
      expect(kinds.get(kind)?.length ?? 0, kind).toBeGreaterThan(0);
    }
    expect((kinds.get('tile_sand_star') ?? []).every(([, y]) => y === 2)).toBe(true);
    // A long strand: a starfish here and there on the wet sand.
    const strand = detailsIn(view(['-'.repeat(400), '.'.repeat(400), '.'.repeat(400)]));
    const stars = strand.get('tile_sand_star') ?? [];
    expect(stars.length).toBeGreaterThan(2);
    expect(stars.every(([, y]) => y === 1)).toBe(true);
    const onSand = ['tile_sand_shell', 'tile_sand_drift', 'tile_sand_star']
      .flatMap((k) => kinds.get(k) ?? [])
      .filter(([, y]) => y >= 2 && y < 30).length;
    expect(onSand).toBeLessThan(SIZE * 28 * 0.12);
  });

  /** A lake in a meadow: open water in the middle, a shallow ring, grass round it. */
  const lake = view(
    Array.from({ length: SIZE }, (_, y) =>
      Array.from({ length: SIZE }, (_, x) => {
        const d = Math.max(Math.abs(x - 24), Math.abs(y - 24));
        return d < 14 ? 'L' : d < 16 ? 'l' : ',';
      }).join(''),
    ),
  );

  it('grows reeds on the banks, against the side the water lies on', () => {
    const kinds = detailsIn(lake);
    const reeds = [...kinds].filter(([k]) => k.startsWith('reeds_'));
    expect(reeds.length).toBeGreaterThan(1);
    for (const [kind, spots] of reeds) {
      const steps: Record<string, readonly [number, number]> = {
        reeds_n: [0, -1],
        reeds_e: [1, 0],
        reeds_s: [0, 1],
        reeds_w: [-1, 0],
      };
      const [dx, dy] = steps[kind] ?? [0, 0];
      for (const [x, y] of spots) {
        expect(lake.terrain[y * SIZE + x], kind).toBe(tileIdForMapChar(','));
        expect(lake.terrain[(y + dy) * SIZE + x + dx], kind).toBe(tileIdForMapChar('l'));
      }
    }
  });

  it('floats lily pads on the open water only, in beds', () => {
    const pads = detailsIn(lake).get('lily_pad') ?? [];
    expect(pads.length).toBeGreaterThan(5);
    expect(pads.length).toBeLessThan(28 * 28 * 0.5);
    for (const [x, y] of pads) expect(lake.terrain[y * SIZE + x]).toBe(tileIdForMapChar('L'));
  });

  it('keeps reeds and pads away from the dock', () => {
    const rows = Array.from({ length: SIZE }, (_, y) =>
      (y < 20 ? 'L' : y < 22 ? 'l' : ',').repeat(SIZE),
    );
    const docked = view(
      rows.map((row, y) => (y >= 10 && y < 23 ? `${row.slice(0, 24)}#${row.slice(25)}` : row)),
    );
    const kinds = detailsIn(docked);
    const near = [...kinds]
      .filter(([k]) => k.startsWith('reeds_') || k === 'lily_pad')
      .flatMap(([, spots]) => spots)
      .filter(([x, y]) => Math.abs(x - 24) <= 2 && y >= 8);
    expect(near).toEqual([]);
  });

  it('grows reeds along the brook too', () => {
    const meadow = view(Array.from({ length: SIZE }, () => ','.repeat(SIZE)));
    const brook = new Set(Array.from({ length: SIZE }, (_, y) => y * SIZE + 20));
    const reeds = [...detailsIn(meadow, brook)].filter(([k]) => k.startsWith('reeds_'));
    expect(reeds.length).toBeGreaterThan(0);
    for (const [kind, spots] of reeds) {
      for (const [x] of spots) expect(x, kind).toBe(kind === 'reeds_e' ? 19 : 21);
    }
  });
});
