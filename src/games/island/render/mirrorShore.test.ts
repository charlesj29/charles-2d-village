import { Texture } from 'three';
import { describe, expect, it } from 'vitest';
import { ISLAND_CONFIG } from '../core/config';
import { loadBakedIsland } from '../core/world/bakedIsland';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { TileId } from '../core/world/tiles';
import { createLightingUniforms } from './lighting';
import { createMeadowMaterial } from './meadowMaterial';
import { MIRROR_REACH_PX } from './mirrorShader';
import { mirrorArea, mirrorShore, NO_WATER, type MirrorArea } from './mirrorShore';
import { createLightsMaterial, createShadowMaterial, createSpriteMaterial } from './spriteMaterial';
import { createSwayMaterial } from './swayMaterial';

const SIZE = 12;
const TILE = 16;
const SHORE = ISLAND_CONFIG.render.lake.shoreTiles;
/** A lake in rows 5 to 9, two tiles in from the sides. */
const terrain = Uint8Array.from({ length: SIZE * SIZE }, (_, i) => {
  const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
  return x >= 2 && x < 10 && y >= 5 && y < 10 ? TileId.LakeWater : TileId.Sand;
});
const LAKE = { width: SIZE, height: SIZE, terrain };

function areaOf(world: Parameters<typeof mirrorArea>[0], reachPx: number): MirrorArea {
  const area = mirrorArea(world, TILE, reachPx);
  if (!area) throw new Error('no lake');
  return area;
}

describe('the area of the mirror', () => {
  it('is the lake and the land it reaches above it', () => {
    expect(mirrorArea(LAKE, TILE, 40)).toEqual({ left: 32, top: 40, width: 128, height: 120 });
  });

  it('stays on the map', () => {
    expect(areaOf(LAKE, 999).top).toBe(0);
  });

  it('is nothing on an island without a lake', () => {
    const dry = { ...LAKE, terrain: new Uint8Array(SIZE * SIZE).fill(TileId.Sand) };
    expect(mirrorArea(dry, TILE, 40)).toBeNull();
  });
});

describe('the shore of the mirror', () => {
  const shore = mirrorShore(LAKE, areaOf(LAKE, 48), TILE, SHORE);
  const middle = Math.floor(shore.columns / 2);
  const column = (values: Float32Array): number[] =>
    Array.from({ length: shore.rows }, (_, row) => values[row * shore.columns + middle] ?? NaN);
  const [down, up] = [column(shore.down), column(shore.up)];
  const firstWet = down.indexOf(0);

  it('counts down the bank to the water', () => {
    expect(firstWet).toBeGreaterThan(0);
    expect(down.slice(0, firstWet)).toEqual(
      Array.from({ length: firstWet }, (_, row) => (firstWet - row) * 2),
    );
  });

  it('counts up to the bank from the water, and not from the land', () => {
    expect(up.slice(0, firstWet).every((px) => px === 0)).toBe(true);
    expect(up.slice(firstWet, firstWet + 3)).toEqual([2, 4, 6]);
  });

  it('knows that there is no water below the lake', () => {
    expect(down.at(-1)).toBe(NO_WATER);
  });
});

describe('what shows in the lake', () => {
  it("is not the home island's houses: they stand too far off (user decision)", () => {
    const world = loadBakedIsland();
    const area = areaOf(world, MIRROR_REACH_PX);
    const { down, columns } = mirrorShore(world, area, TILE, SHORE);
    const houses = world.objects.filter(({ kind }) => OBJECT_REGISTRY[kind].door);
    expect(houses.some(({ kind }) => kind === 'inn')).toBe(true);
    for (const { kind, x, y } of houses) {
      const { width, height } = OBJECT_REGISTRY[kind].footprint;
      const row = Math.floor(((y + height) * TILE - 1 - area.top) / 2);
      for (let px = 0; px < width * TILE; px += 2) {
        const at = Math.floor((x * TILE + px - area.left) / 2);
        if (row < 0 || at < 0 || at >= columns) continue;
        expect(down[row * columns + at] ?? NO_WATER, kind).toBeGreaterThan(MIRROR_REACH_PX);
      }
    }
  });

  it('is whatever stands, and not its shadow', () => {
    const atlas = new Texture();
    const lighting = createLightingUniforms();
    const standing = [
      createSpriteMaterial(atlas, lighting),
      createLightsMaterial(atlas, lighting),
      createSwayMaterial(atlas, lighting, 1),
      createMeadowMaterial(atlas, lighting, { swayPx: 1, brushPx: 1 }),
    ];
    for (const { uniforms } of standing) expect(uniforms).toHaveProperty('uMirroring');
    expect(createShadowMaterial(atlas).uniforms).not.toHaveProperty('uMirroring');
  });
});
