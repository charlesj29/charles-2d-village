import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { AtlasFrame } from '@/shared/render/atlasLayout';
import { ISLAND_CONFIG } from '../core/config';
import type { World } from '../core/world/world';
import { lampLightingOrigin, lanternThresholds } from './dawnAndDusk';
import type { LightingUniforms } from './lighting';
import type { SpriteInstance } from './objectSprites';
import { createSpriteGeometry } from './spriteGeometry';
import type { SpriteMaterial } from './spriteMaterial';

interface LanternLightsProps {
  readonly world: World;
  /** The lamps' light overlay sprite, and where each lamp's overlay goes. */
  readonly frame: AtlasFrame;
  readonly instances: readonly SpriteInstance[];
  /** The window-light material (untinted, hidden while the lamps are off). */
  readonly material: SpriteMaterial;
  readonly lighting: LightingUniforms;
}

/**
 * The lamp posts' (and the path lanterns') glow, lit one by one: as the evening light rises, each lamp
 * comes on at its own point, nearest the village well first, then outwards
 * along the paths (and they go out the same way at dawn).
 */
export function LanternLights({
  world,
  frame,
  instances,
  material,
  lighting,
}: LanternLightsProps): JSX.Element {
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const thresholds = useMemo(() => {
    const origin = lampLightingOrigin(world, ISLAND_CONFIG.map.tileSizePx);
    return lanternThresholds(instances, origin, ISLAND_CONFIG.lanterns);
  }, [world, instances]);
  const meshes = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    thresholds.forEach((threshold, i) => {
      const mesh = meshes.current[i];
      if (mesh) mesh.visible = evening >= threshold;
    });
  });

  return (
    <group>
      {instances.map((instance, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={geometry}
          material={material}
          position={[instance.x, instance.y, instance.z]}
          visible={false}
        />
      ))}
    </group>
  );
}
