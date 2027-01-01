import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { squareTileKey } from '../assets/paintSquare';
import { forestDepth } from '../core/systems/woodland';
import { squareTiles, villageSquare } from '../core/world/square';
import { OBJECT_REGISTRY } from '../core/world/objects';
import { getDoorFrontTile, type World } from '../core/world/world';
import { ISLAND_CONFIG } from '../core/config';
import { spriteCatalogFor } from './spriteCatalog';
import { tileLayersAt, type SquarePaving } from './tileLayers';
import { groundDetailsAt, type BrookTiles } from './groundDetails';
import { perWorld } from './perWorld';
import { buildChunkGeometryData } from './tilemapGeometry';
import { createPatchTexture, isGrassSprite } from './grassPatches';
import { createForestUniforms, updateForest } from './forestShader';
import { createGroundTexture, groundFields, groundReach, type GroundFields } from './groundFields';
import { createGroundUniforms } from './groundShader';
import { createLakeUniforms, updateLake } from './lakeShader';
import { createWaterDepthTexture, waterDepths } from './seaDepth';
import type { SeaMood } from './seaMood';
import { createSeaUniforms, updateSea } from './seaShader';
import { stoneLanes } from './stoneLanes';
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

/** The tiles doors stand on. */
function doorTiles(world: World): Set<number> {
  const doors = new Set<number>();
  for (const object of world.objects) {
    if (!OBJECT_REGISTRY[object.kind].door) continue;
    const front = getDoorFrontTile(object);
    doors.add((front.y - 1) * world.width + front.x);
  }
  return doors;
}

/** The ground's outlines and the water's depths take a while, and are the same every time. */
const groundFieldsOf = perWorld((world: World) =>
  groundFields(world, squareTiles(world), doorTiles(world)),
);
const waterDepthsOf = perWorld((world: World) => waterDepths(world, brookTilesOf(world)));

function buildChunkGeometries(props: TilemapProps, fields: GroundFields): BufferGeometry[] {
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
          ...tileLayersAt(world, x, y, catalog, groundReach(fields, x, y), square),
          ...groundDetailsAt(world, x, y, catalog, brook, square),
        ],
        atlas.frame,
        isGrassSprite,
      );
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
      geometry.setAttribute('uv', new BufferAttribute(data.uvs, 2));
      geometry.setAttribute('animStride', new BufferAttribute(data.animStrides, 1));
      geometry.setAttribute('patchable', new BufferAttribute(data.patchables, 1));
      geometry.setAttribute('part', new BufferAttribute(data.parts, 1));
      geometry.setIndex(new BufferAttribute(data.indices, 1));
      geometry.computeBoundingSphere(); // lets Three.js skip chunks outside the view
      geometries.push(geometry);
    }
  }
  return geometries;
}

/**
 * The terrain: one merged mesh per chunk, sharing one material and the atlas
 * texture. The material also cuts the ground along its smooth outlines, and shades soft, dithered grass
 * patches, the lake and the sea.
 */
export function Tilemap(props: TilemapProps): JSX.Element {
  const { atlas, waterFrameSeconds, waterFrameCount, seaMood } = props;
  const { world, tileSizePx } = props;
  const fields = groundFieldsOf(world);
  // Rebuilt only when the world or atlas changes (props are stable otherwise).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometries = useMemo(() => buildChunkGeometries(props, fields), [fields, props.atlas]);
  const patchTexture = useMemo(
    () =>
      createPatchTexture(
        world.width,
        world.height,
        ISLAND_CONFIG.render.grassPatches.noise,
        forestDepth(world, ISLAND_CONFIG.woodland),
      ),
    [world],
  );
  const depthTexture = useMemo(() => createWaterDepthTexture(waterDepthsOf(world)), [world]);
  const groundTexture = useMemo(
    () => createGroundTexture(fields, stoneLanes(world, ISLAND_CONFIG.render.stoneLanes)),
    [fields, world],
  );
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
          ...createGroundUniforms(groundTexture),
          ...createForestUniforms(ISLAND_CONFIG.render.forestFloor),
        },
        props.lighting,
      ),
    [atlas, patchTexture, depthTexture, groundTexture, world, tileSizePx, props.lighting],
  );

  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries]);
  useEffect(() => () => patchTexture.dispose(), [patchTexture]);
  useEffect(() => () => depthTexture.dispose(), [depthTexture]);
  useEffect(() => () => groundTexture.dispose(), [groundTexture]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }, deltaSeconds) => {
    showAnimationFrameAt(material, clock.elapsedTime, waterFrameSeconds, waterFrameCount);
    const mood = seaMood();
    updateSea(material.uniforms, mood, deltaSeconds);
    updateLake(material.uniforms, mood);
    updateForest(material.uniforms, mood, deltaSeconds, ISLAND_CONFIG.render.forestFloor);
  });

  return (
    <group>
      {geometries.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} material={material} />
      ))}
    </group>
  );
}
