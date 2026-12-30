import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { LIGHT_POOL_KEYS } from '../assets/paintGround';
import { lightsKey } from '../assets/paintLights';
import { PATH_LANTERN_KEY, PATH_LANTERN_SPRITE } from '../assets/paintPathLantern';
import { roofSnowKey } from '../assets/paintRoofSnow';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { lanternFoot } from '../core/systems/pathLanterns';
import type { World } from '../core/world/world';
import { lampLightingOrigin, lanternThresholds } from './dawnAndDusk';
import { LanternLights } from './LanternLights';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { SpriteBatch } from './SpriteBatch';
import { createSpriteGeometry } from './spriteGeometry';
import {
  createLightsMaterial,
  createMistMaterial,
  createShadowMaterial,
  createSpriteMaterial,
  setMistOpacity,
} from './spriteMaterial';
import { GROUND_DECAL_Z, SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Over flat decorations, under anything standing (as the lamp posts' pools). */
const POOL_Z = GROUND_DECAL_Z + 0.1;
/** The snow, then the light, sit a hair in front of the stone. */
const SNOW_Z_OFFSET = 0.0005;
const LIGHTS_Z_OFFSET = 0.001;
/** How far its sprite reaches below its foot's middle (px). */
const BASE_PX = 3;

interface PathLanternsProps {
  readonly state: GameState;
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** How wintry it is (0..1): the snow on their caps. */
  readonly winter: () => number;
}

/**
 * The little stone lanterns beside the village paths (island only). At dusk they come on one by one
 * with the lamp posts, from the well outwards, each with a small pool of light.
 */
export function PathLanterns({
  state,
  world,
  atlas,
  lighting,
  winter,
}: PathLanternsProps): JSX.Element {
  const placed = useMemo(() => {
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const feet = state.pathLanterns.map((l) => lanternFoot(l, tile));
    const stones = feet.map(({ x, y }) => ({
      x,
      y: worldYFromMapPx(y + BASE_PX) + PATH_LANTERN_SPRITE.height / 2,
      z: standingSpriteZ(y + BASE_PX),
    }));
    return {
      stones,
      snow: stones.map((s) => ({ ...s, z: s.z + SNOW_Z_OFFSET })),
      lights: stones.map((s) => ({ ...s, z: s.z + LIGHTS_Z_OFFSET })),
      shadows: feet.map(({ x, y }) => ({ x: x + 2, y: worldYFromMapPx(y + 2), z: SHADOW_Z })),
      pools: feet.map(({ x, y }) => ({ x, y: worldYFromMapPx(y + 1), z: POOL_Z })),
    };
  }, [state]);
  const thresholds = useMemo(
    () =>
      lanternThresholds(
        placed.lights,
        lampLightingOrigin(world, ISLAND_CONFIG.map.tileSizePx),
        ISLAND_CONFIG.lanterns,
      ),
    [placed, world],
  );
  const materials = useMemo(
    () => ({
      stone: createSpriteMaterial(atlas.texture, lighting),
      shadow: createShadowMaterial(atlas.texture, lighting),
      snow: createMistMaterial(atlas.texture, lighting),
      lights: createLightsMaterial(atlas.texture, lighting),
      pool: createMistMaterial(atlas.texture, DAYLIGHT),
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => Object.values(materials).forEach((material) => material.dispose()),
    [materials],
  );
  const poolGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(LIGHT_POOL_KEYS.pathLantern)),
    [atlas],
  );
  useEffect(() => () => poolGeometry.dispose(), [poolGeometry]);
  const pools = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    setMistOpacity(materials.snow, winter());
    setMistOpacity(materials.pool, evening);
    thresholds.forEach((threshold, i) => {
      const pool = pools.current[i];
      if (pool) pool.visible = evening >= threshold;
    });
  });

  return (
    <group>
      <SpriteBatch
        frame={atlas.frame(SHADOW_KEYS.small)}
        material={materials.shadow}
        instances={placed.shadows}
      />
      <SpriteBatch
        frame={atlas.frame(PATH_LANTERN_KEY)}
        material={materials.stone}
        instances={placed.stones}
      />
      <SpriteBatch
        frame={atlas.frame(roofSnowKey(PATH_LANTERN_KEY))}
        material={materials.snow}
        instances={placed.snow}
      />
      <LanternLights
        world={world}
        frame={atlas.frame(lightsKey(PATH_LANTERN_KEY))}
        instances={placed.lights}
        material={materials.lights}
        lighting={lighting}
      />
      {placed.pools.map(({ x, y, z }, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            pools.current[i] = mesh;
          }}
          geometry={poolGeometry}
          material={materials.pool}
          position={[x, y, z]}
          visible={false}
        />
      ))}
    </group>
  );
}
