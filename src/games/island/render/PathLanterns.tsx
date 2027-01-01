import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type JSX } from 'react';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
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
import type { LightingUniforms } from './lighting';
import { shine } from './nightLight';
import { SpriteBatch } from './SpriteBatch';
import {
  createLightsMaterial,
  createMistMaterial,
  createShadowMaterial,
  createSpriteMaterial,
  setMistOpacity,
} from './spriteMaterial';
import { useLightSources } from './useLightSources';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** The snow, then the light, sit a hair in front of the stone. */
const SNOW_Z_OFFSET = 0.0005;
const LIGHTS_Z_OFFSET = 0.001;
/** How far its sprite reaches below its foot's middle (px). */
const BASE_PX = 3;
/** Its flame, above its foot (px). */
const FLAME_UP_PX = 4;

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
      feet,
      stones,
      snow: stones.map((s) => ({ ...s, z: s.z + SNOW_Z_OFFSET })),
      lights: stones.map((s) => ({ ...s, z: s.z + LIGHTS_Z_OFFSET })),
      shadows: feet.map(({ x, y }) => ({ x: x + 2, y: worldYFromMapPx(y + 2), z: SHADOW_Z })),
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
    }),
    [atlas, lighting],
  );
  useEffect(
    () => () => Object.values(materials).forEach((material) => material.dispose()),
    [materials],
  );

  const lights = useLightSources(lighting, placed.feet.length);

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    setMistOpacity(materials.snow, winter());
    const { strength, pathLanternPx } = ISLAND_CONFIG.lamplight;
    placed.feet.forEach(({ x, y }, i) => {
      const lit = evening >= (thresholds[i] ?? 1);
      shine(lights[i], { x, y: y - FLAME_UP_PX }, pathLanternPx, lit ? strength * evening : 0);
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
    </group>
  );
}
