import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { squareTileKey } from '../assets/paintSquare';
import { squareTiles, villageSquare } from '../core/world/square';
import { getTileDefinition, isLakeSurface, isSeaTile } from '../core/world/tiles';
import type { World } from '../core/world/world';
import { ISLAND_CONFIG } from '../core/config';
import { spriteCatalogFor } from './spriteCatalog';
import { tileLayersAt, type SquarePaving } from './tileLayers';
import { groundDetailsAt, type BrookTiles } from './groundDetails';
import { buildChunkGeometryData } from './tilemapGeometry';
import { createPatchTexture, isGrassSprite } from './grassPatches';
import { createLakeUniforms, LAKE_PART, updateLake } from './lakeShader';
import { createWaterDepthTexture } from './seaDepth';
import type { SeaMood } from './seaMood';
import { createSeaUniforms, SEA_PART, updateSea } from './seaShader';
import { showAnimationFrameAt } from './spriteMaterial';
import { createTilemapMaterial } from './tilemapMaterial';
import type { LightingUniforms } from './lighting';

interface TilemapProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly tileSizePx: number;
  readonly chunkSizeTiles: number;
  readonly waterFrameSeconds: number;
  /** Frames in every animated tile strip. */
  readonly waterFrameCount: number;
  readonly lighting: LightingUniforms;
  /** How the sea looks just now (asked once per rendered frame). */
  readonly seaMood: () => SeaMood;
}

/** The brook's tiles, so its banks grow reeds like the lake's. */
function brookTilesOf(world: World): BrookTiles {
  return new Set(
    world.objects.filter((o) => o.kind.startsWith('brook')).map((o) => o.y * world.width + o.x),
  );
}

/** The village square's cobbles, each tile's piece of the rings round the well. */
function squarePavingOf(world: World): SquarePaving {
  const square = villageSquare(world.objects);
  const paving = new Map<number, string>();
  if (!square) return paving;
  for (const i of squareTiles(world)) {
    const x = i % world.width;
    const key = squareTileKey(x - square.well.x, Math.floor(i / world.width) - square.well.y);
    if (key) paving.set(i, key);
  }
  return paving;
}

/** What a sprite on this tile is to the sea or the lake: its water, the beach along it, or nothing. */
function seaPartAt(world: World, key: string, x: number, y: number): number {
  const id = world.terrain[y * world.width + x] ?? 0;
  if (isLakeSurface(id)) {
    if (key.startsWith('tile_lake_water')) return LAKE_PART.middle;
    if (/^(tile|edge|corner)_lake_shallow/.test(key)) return LAKE_PART.shallows;
    return /^(edge|corner)_sand_/.test(key) ? LAKE_PART.edge : SEA_PART.none;
  }
  if (!isSeaTile(id)) return SEA_PART.none;
  if (key.startsWith(getTileDefinition(id).spriteKey)) return SEA_PART.water;
  return /^(edge|corner)_sand_/.test(key) ? SEA_PART.edge : SEA_PART.none;
}

function buildChunkGeometries(props: TilemapProps): BufferGeometry[] {
  const { world, atlas, tileSizePx, chunkSizeTiles } = props;
  const catalog = spriteCatalogFor(atlas);
  const brook = brookTilesOf(world);
  const square = squarePavingOf(world);
  const geometries: BufferGeometry[] = [];
  for (let top = 0; top < world.height; top += chunkSizeTiles) {
    for (let left = 0; left < world.width; left += chunkSizeTiles) {
      const region = {
        left,
        top,
        width: Math.min(chunkSizeTiles, world.width - left),
        height: Math.min(chunkSizeTiles, world.height - top),
      };
      const data = buildChunkGeometryData(
        region,
        tileSizePx,
        (x, y) => [
          ...tileLayersAt(world, x, y, catalog, square),
          ...groundDetailsAt(world, x, y, catalog, brook, square),
        ],
        atlas.frame,
        isGrassSprite,
        (key, x, y) => seaPartAt(world, key, x, y),
      );
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
      geometry.setAttribute('uv', new BufferAttribute(data.uvs, 2));
      geometry.setAttribute('animStride', new BufferAttribute(data.animStrides, 1));
      geometry.setAttribute('patchable', new BufferAttribute(data.patchables, 1));
      geometry.setAttribute('seaPart', new BufferAttribute(data.seaParts, 1));
      geometry.setIndex(new BufferAttribute(data.indices, 1));
      geometry.computeBoundingSphere(); // lets Three.js skip chunks outside the view
      geometries.push(geometry);
    }
  }
  return geometries;
}

/**
 * The terrain: one merged mesh per chunk, sharing one material and the atlas
 * texture. The material also shades soft, dithered grass patches, and the sea.
 */
export function Tilemap(props: TilemapProps): JSX.Element {
  const { atlas, waterFrameSeconds, waterFrameCount, seaMood } = props;
  // Rebuilt only when the world or atlas changes (props are stable otherwise).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometries = useMemo(() => buildChunkGeometries(props), [props.world, props.atlas]);
  const { world, tileSizePx } = props;
  const patchTexture = useMemo(
    () => createPatchTexture(world.width, world.height, ISLAND_CONFIG.render.grassPatches.noise),
    [world],
  );
  const depthTexture = useMemo(() => createWaterDepthTexture(world, brookTilesOf(world)), [world]);
  const material = useMemo(
    () =>
      createTilemapMaterial(
        atlas.texture,
        patchTexture,
        { width: world.width * tileSizePx, height: world.height * tileSizePx },
        ISLAND_CONFIG.render.grassPatches,
        {
          ...createSeaUniforms(depthTexture, world, ISLAND_CONFIG.render.sea),
          ...createLakeUniforms(ISLAND_CONFIG.render.lake),
        },
        props.lighting,
      ),
    [atlas, patchTexture, depthTexture, world, tileSizePx, props.lighting],
  );

  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries]);
  useEffect(() => () => patchTexture.dispose(), [patchTexture]);
  useEffect(() => () => depthTexture.dispose(), [depthTexture]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }, deltaSeconds) => {
    showAnimationFrameAt(material, clock.elapsedTime, waterFrameSeconds, waterFrameCount);
    const mood = seaMood();
    updateSea(material.uniforms, mood, deltaSeconds);
    updateLake(material.uniforms, mood);
  });

  return (
    <group>
      {geometries.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} material={material} />
      ))}
    </group>
  );
}
