import { describe, expect, it } from 'vitest';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { squareTiles } from '../core/world/square';
import { isSeaTile, tileIdForMapChar, TileId } from '../core/world/tiles';
import { GROUND_SAMPLES_PER_TILE, groundFields, groundReach, SAMPLE_PX } from './groundFields';

function view(rows: readonly string[]): { width: number; height: number; terrain: Uint8Array } {
  const ids = rows
    .join('')
    .split('')
    .map((c) => tileIdForMapChar(c) ?? 0);
  return { width: rows[0]?.length ?? 0, height: rows.length, terrain: new Uint8Array(ids) };
}

/** The samples right in the middle of a tile. */
function middleOf(width: number, tileX: number, tileY: number): number[] {
  const n = GROUND_SAMPLES_PER_TILE;
  return [1, 2].flatMap((dy) => [1, 2].map((dx) => (tileY * n + dy) * width + tileX * n + dx));
}

describe('the ground’s outlines', () => {
  const island = loadBakedIsland();
  const fields = groundFields(island, squareTiles(island));

  it('keep the middle of every tile on its own ground, so you walk where it looks like you can', () => {
    for (let y = 0; y < island.height; y++) {
      for (let x = 0; x < island.width; x++) {
        const id = island.terrain[y * island.width + x] ?? 0;
        for (const i of middleOf(fields.width, x, y)) {
          const where = `${String(x)},${String(y)}`;
          expect((fields.land[i] ?? 0) > 0, where).toBe(!isSeaTile(id));
          expect((fields.path[i] ?? 0) > 0, where).toBe(id === TileId.Path);
          if (id === TileId.Grass) expect(fields.grass[i], where).toBeGreaterThan(-4);
          if (id === TileId.Sand || isSeaTile(id)) expect(fields.grass[i], where).toBeLessThan(0);
        }
      }
    }
  });

  it('never pinch a path off between two of its tiles', () => {
    const n = GROUND_SAMPLES_PER_TILE;
    const isPath = (x: number, y: number): boolean =>
      island.terrain[y * island.width + x] === TileId.Path;
    for (let y = 1; y < island.height - 1; y++) {
      for (let x = 1; x < island.width - 1; x++) {
        if (!isPath(x, y) || !isPath(x + 1, y)) continue;
        const seam = (y * n + n / 2) * fields.width + (x + 1) * n;
        expect(fields.path[seam], `${String(x)},${String(y)}`).toBeGreaterThan(0);
      }
    }
  });

  it('round off the corners of the tiles, and wander along a straight coast', () => {
    const size = 24;
    const coast = view(
      Array.from({ length: size }, (_, y) => (y < 12 ? '-'.repeat(size) : '.'.repeat(size))),
    );
    const { land, width, height } = groundFields(coast);
    // How far the shore is from where the tiles meet, all along it: a little, and never the same.
    const middle = (height / 2) * width;
    const off = [...land.slice(middle, middle + width)];
    expect(Math.max(...off) - Math.min(...off)).toBeGreaterThan(1);
    for (const px of off) expect(Math.abs(px)).toBeLessThan(2 * SAMPLE_PX);

    const corner = groundFields(view(['-----', '-----', '--...', '--...', '--...']));
    // (The very corner of the land's first tile is under water now.)
    const at = 2 * GROUND_SAMPLES_PER_TILE * (corner.width + 1);
    expect(corner.land[at]).toBeLessThan(0);
  });

  it('measure how far in or out every spot is, in pixels', () => {
    const { land, width } = fields;
    for (let i = 1; i < land.length; i++) {
      if (i % width === 0) continue;
      // Distances never change faster than you move.
      expect(Math.abs((land[i] ?? 0) - (land[i - 1] ?? 0))).toBeLessThan(SAMPLE_PX * 1.05);
    }
  });

  it('leave a lip of sand where a meadow comes down to the sea', () => {
    const { land, grass } = fields;
    grass.forEach((px, i) => {
      if (px > 0) expect(land[i]).toBeGreaterThan(3.9);
    });
  });

  it('bring a path right up to the door it leads to, and only there', () => {
    const rows = [',,,,,', ',,,,,', ',,=,,', ',,=,,', ',,=,,'];
    const door = 1 * 5 + 2;
    const [i] = middleOf(5 * GROUND_SAMPLES_PER_TILE, 2, 1);
    expect(groundFields(view(rows)).path[i ?? 0]).toBeLessThan(0);
    expect(groundFields(view(rows), new Set(), new Set([door])).path[i ?? 0]).toBeGreaterThan(0);
  });
});

describe('what comes into a tile', () => {
  it('is only its own ground well away from anything else', () => {
    const meadow = groundFields(view(Array.from({ length: 9 }, () => ','.repeat(9))));
    const reach = groundReach(meadow, 4, 4);
    expect(reach.grass).toBeGreaterThan(0);
    for (const kind of ['sea', 'sand', 'path'] as const) {
      expect(reach[kind], kind).toBeLessThan(0);
    }
  });

  it('is its neighbours’ ground too along an edge', () => {
    const shore = groundFields(view(['-----', '-----', '.....', ',,,,,', ',,,,,']));
    expect(groundReach(shore, 2, 1).sand).toBeGreaterThan(0);
    expect(groundReach(shore, 2, 2).sea).toBeGreaterThan(0);
    expect(groundReach(shore, 2, 2).grass).toBeGreaterThan(0);
  });
});
