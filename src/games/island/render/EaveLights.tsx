import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Group } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { EAVE_LIGHTS_FRAME_COUNT, eaveLightsKey } from '../assets/paintEaveLights';
import { ISLAND_CONFIG } from '../core/config';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import type { SpriteInstance } from './objectSprites';
import { SpriteBatch } from './SpriteBatch';
import { createSpriteMaterial, showAnimationFrameAt } from './spriteMaterial';

/** In front of the building, its roof snow and its window lights. */
const EAVE_LIGHTS_Z_OFFSET = 0.0015;

interface EaveLightsProps {
  readonly atlas: SpriteAtlas;
  /** Every building batch (those with eave lights are picked out). */
  readonly batches: readonly (readonly [string, readonly SpriteInstance[]])[];
  readonly lighting: LightingUniforms;
  /** How wintry it is (0..1). */
  readonly winter: () => number;
}

/**
 * String lights along the homes' eaves in winter, twinkling after dark. They shine by themselves
 * (drawn untinted), so they stay bright in the night tint.
 */
export function EaveLights({ atlas, batches, lighting, winter }: EaveLightsProps): JSX.Element {
  const settings = ISLAND_CONFIG.winterLights;
  const material = useMemo(() => createSpriteMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => material.dispose(), [material]);
  const groupRef = useRef<Group>(null);
  const lit = useMemo(
    () =>
      batches
        .filter(([key]) => atlas.has(eaveLightsKey(key)))
        .map(([key, instances]) => {
          const over = instances.map((i) => ({ ...i, z: i.z + EAVE_LIGHTS_Z_OFFSET }));
          return [eaveLightsKey(key), over] as const;
        }),
    [batches, atlas],
  );

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    group.visible =
      winter() >= settings.fromWinter && lighting.uLightsOn.value >= settings.fromDark;
    if (!group.visible) return;
    showAnimationFrameAt(
      material,
      clock.elapsedTime,
      settings.twinkleSeconds,
      EAVE_LIGHTS_FRAME_COUNT,
    );
  });

  return (
    <group ref={groupRef} visible={false}>
      {lit.map(([key, instances]) => (
        <SpriteBatch
          key={`eave:${key}:${String(instances.length)}`}
          frame={atlas.frame(key)}
          material={material}
          instances={instances}
        />
      ))}
    </group>
  );
}
