import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type JSX } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { lightsKey } from '../assets/paintLights';
import { roofSnowKey } from '../assets/paintRoofSnow';
import { FIRE_FRAME_COUNT } from '../assets/paintFurniture';
import { SLEEPING_CAT_FRAME_COUNT, SLEEPING_CAT_KEY } from '../assets/paintCat';
import { PASTURE_GATE_KEY } from '../assets/paintRunProps';
import { FLOWER_FRAME_COUNT } from '../assets/paintObjects';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { LanternLights } from './LanternLights';
import { HouseLights, MarketStall } from './VillageNightObjects';
import { HOUSE_LIGHT_KEYS, MARKET_STALL_KEY } from './villageNight';
import { createSwayMaterial, isSwayingSprite, setBreeze } from './swayMaterial';
import { placeObjectShadows } from './objectShadows';
import { placeObjectSprites, type SpriteInstance } from './objectSprites';
import { objectSpriteKey } from './objectSpriteKeys';
import { createSpriteGeometry } from './spriteGeometry';
import {
  createLightsMaterial,
  createMistMaterial,
  createShadowMaterial,
  createSpriteMaterial,
  setMistOpacity,
  showAnimationFrameAt,
  type SpriteMaterial,
} from './spriteMaterial';

/** Sprites animated on the fire's clock (faster than the flowers' sway). */
const FIRE_SPRITE_KEYS: ReadonlySet<string> = new Set(['fireplace', 'fireplace_small']);

/** The sleeping cat breathes slowly (its strip is one long, calm loop). */
const CAT_FRAME_SECONDS = 0.38;

/** Lamp posts' glow comes on one by one (a wave at dusk), not with the windows. */
const LANTERN_LIGHTS_KEY = lightsKey('lamp_post');

/** Window lights sit a hair in front of their building so they win the depth test. */
const LIGHTS_Z_OFFSET = 0.001;
/** Roof snow sits a hair in front of its building too (behind the window lights). */
const SNOW_Z_OFFSET = 0.0005;

interface SpriteBatchProps {
  readonly frame: AtlasFrame;
  readonly material: SpriteMaterial;
  readonly instances: readonly SpriteInstance[];
}

/** All copies of one sprite in a single draw call. */
function SpriteBatch({ frame, material, instances }: SpriteBatchProps): JSX.Element {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const placer = new Object3D();
    instances.forEach((instance, index) => {
      placer.position.set(instance.x, instance.y, instance.z);
      placer.updateMatrix();
      mesh.setMatrixAt(index, placer.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [instances]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, instances.length]}
      // Instances span the whole map; per-batch culling isn't worth it for ~40 batches.
      frustumCulled={false}
    />
  );
}

interface WorldObjectsProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly tileSizePx: number;
  readonly flowerFrameSeconds: number;
  readonly lighting: LightingUniforms;
  /** How strong the breeze is now (trees, bushes and grass sway with it). */
  readonly windStrength?: () => number;
  /** The time of day the scene shows (houses go to bed, the stall closes at night). */
  readonly sceneTime?: () => number;
  /** How wintry it is (0..1): the snow on the roofs fades in with it. */
  readonly winter?: () => number;
}

/**
 * Trees, bushes, rocks, flowers, tufts, fence, mailbox and cabin — one instanced
 * mesh per sprite — plus their soft shadows (one blended instanced mesh per shadow shape).
 */
export function WorldObjects({
  world,
  atlas,
  tileSizePx,
  flowerFrameSeconds,
  lighting,
  windStrength,
  sceneTime,
  winter,
}: WorldObjectsProps): JSX.Element {
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const lightsMaterial = useMemo(
    () => createLightsMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  // The fireplace flickers on its own clock: a second pair of materials.
  const fireMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const fireLightsMaterial = useMemo(
    () => createLightsMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  const catMaterial = useMemo(
    () => createSpriteMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => material.dispose(), [material]);
  // Snow on the roofs: blended over each building, faded in with winter.
  const snowMaterial = useMemo(
    () => createMistMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => snowMaterial.dispose(), [snowMaterial]);
  useEffect(() => () => catMaterial.dispose(), [catMaterial]);
  const swayMaterial = useMemo(
    () => createSwayMaterial(atlas.texture, lighting, ISLAND_CONFIG.breeze.swayPx),
    [atlas, lighting],
  );
  useEffect(() => () => swayMaterial.dispose(), [swayMaterial]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  useEffect(() => () => lightsMaterial.dispose(), [lightsMaterial]);
  useEffect(() => () => fireMaterial.dispose(), [fireMaterial]);
  useEffect(() => () => fireLightsMaterial.dispose(), [fireLightsMaterial]);

  useFrame(({ clock }) => {
    showAnimationFrameAt(material, clock.elapsedTime, flowerFrameSeconds, FLOWER_FRAME_COUNT);
    const fireSeconds = ISLAND_CONFIG.render.fireFrameSeconds;
    showAnimationFrameAt(fireMaterial, clock.elapsedTime, fireSeconds, FIRE_FRAME_COUNT);
    showAnimationFrameAt(fireLightsMaterial, clock.elapsedTime, fireSeconds, FIRE_FRAME_COUNT);
    setBreeze(swayMaterial, clock.elapsedTime, windStrength?.() ?? 0);
    setMistOpacity(snowMaterial, winter?.() ?? 0);
    showAnimationFrameAt(
      catMaterial,
      clock.elapsedTime,
      CAT_FRAME_SECONDS,
      SLEEPING_CAT_FRAME_COUNT,
    );
  });

  const batches = useMemo(
    () => [
      ...placeObjectSprites(
        world.objects,
        tileSizePx,
        (object) => objectSpriteKey(world, object, atlas),
        atlas.frame,
      ),
    ],
    [world, atlas, tileSizePx],
  );
  // Buildings with window lights get an overlay batch just in front of them.
  const lightsBatches = useMemo(
    () =>
      batches
        .filter(([key]) => atlas.has(lightsKey(key)))
        .map(([key, instances]) => {
          const lit = instances.map((i) => ({ ...i, z: i.z + LIGHTS_Z_OFFSET }));
          return [lightsKey(key), lit] as const;
        }),
    [batches, atlas],
  );
  const snowBatches = useMemo(
    () =>
      batches
        .filter(([key]) => atlas.has(roofSnowKey(key)))
        // (the market stall draws its own, swapping with it at night)
        .filter(([key]) => !(sceneTime && key === MARKET_STALL_KEY))
        .map(([key, instances]) => {
          const over = instances.map((i) => ({ ...i, z: i.z + SNOW_Z_OFFSET }));
          return [roofSnowKey(key), over] as const;
        }),
    [batches, atlas, sceneTime],
  );
  const shadowBatches = useMemo(
    () => [...placeObjectShadows(world.objects, tileSizePx)],
    [world, tileSizePx],
  );

  return (
    <group>
      {shadowBatches.map(([key, instances]) => (
        <SpriteBatch
          key={`shadow:${key}:${String(instances.length)}`}
          frame={atlas.frame(key)}
          material={shadowMaterial}
          instances={instances}
        />
      ))}
      {sceneTime &&
        batches
          .filter(([key]) => key === MARKET_STALL_KEY)
          .map(([key, instances]) => (
            <MarketStall
              key={`stall:${key}:${String(instances.length)}`}
              atlas={atlas}
              instances={instances}
              material={material}
              sceneTime={sceneTime}
              snowMaterial={snowMaterial}
            />
          ))}
      {batches
        .filter(([key]) => !(sceneTime && key === MARKET_STALL_KEY))
        // (it swings open: drawn by Pasture)
        .filter(([key]) => key !== PASTURE_GATE_KEY)
        .map(([key, instances]) => (
          <SpriteBatch
            key={`${key}:${String(instances.length)}`}
            frame={atlas.frame(key)}
            material={
              FIRE_SPRITE_KEYS.has(key)
                ? fireMaterial
                : key === SLEEPING_CAT_KEY
                  ? catMaterial
                  : isSwayingSprite(key)
                    ? swayMaterial
                    : material
            }
            instances={instances}
          />
        ))}
      {snowBatches.map(([key, instances]) => (
        <SpriteBatch
          key={`snow:${key}:${String(instances.length)}`}
          frame={atlas.frame(key)}
          material={snowMaterial}
          instances={instances}
        />
      ))}
      {lightsBatches
        .filter(([key]) => key === LANTERN_LIGHTS_KEY)
        .map(([key, instances]) => (
          <LanternLights
            key={`lanterns:${String(instances.length)}`}
            world={world}
            frame={atlas.frame(key)}
            instances={instances}
            material={lightsMaterial}
            lighting={lighting}
          />
        ))}
      {sceneTime && (
        <HouseLights
          atlas={atlas}
          batches={lightsBatches.filter(([key]) => HOUSE_LIGHT_KEYS.has(key))}
          material={lightsMaterial}
          sceneTime={sceneTime}
        />
      )}
      {lightsBatches
        .filter(([key]) => key !== LANTERN_LIGHTS_KEY)
        .filter(([key]) => !(sceneTime && HOUSE_LIGHT_KEYS.has(key)))
        .map(([key, instances]) => (
          <SpriteBatch
            key={`lights:${key}:${String(instances.length)}`}
            frame={atlas.frame(key)}
            material={
              FIRE_SPRITE_KEYS.has(key.replace(/_lights$/, ''))
                ? fireLightsMaterial
                : lightsMaterial
            }
            instances={instances}
          />
        ))}
    </group>
  );
}
