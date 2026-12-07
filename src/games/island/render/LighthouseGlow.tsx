import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { LIGHTHOUSE_GLOW_KEY, LIGHTHOUSE_LAMP_AT } from '../assets/paintLighthouse';
import { ISLAND_CONFIG } from '../core/config';
import { LIGHTHOUSE_SPRITE } from '../core/world/lighthouse';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { World } from '../core/world/world';
import { DAYLIGHT, type LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createMistMaterial, setMistOpacity } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Just in front of the lighthouse itself (the halo is in the air round its lamp). */
const IN_FRONT = 0.001;

interface LighthouseGlowProps {
  readonly world: World;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/**
 * The soft glow round the lighthouse lamp at night (no beam: just the lamp, lit with the windows,
 * its glass and lamp lit by the night-light overlay). Gives off its own light (not darkened).
 */
export function LighthouseGlow({
  world,
  atlas,
  lighting,
}: LighthouseGlowProps): JSX.Element | null {
  const lighthouse = useMemo(() => world.objects.find((o) => o.kind === 'lighthouse'), [world]);
  const geometry = useMemo(() => createSpriteGeometry(atlas.frame(LIGHTHOUSE_GLOW_KEY)), [atlas]);
  const material = useMemo(() => createMistMaterial(atlas.texture, DAYLIGHT), [atlas]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    const evening = lighting.uLightsOn.value;
    setMistOpacity(material, ISLAND_CONFIG.lighthouse.glowOpacity * evening);
    if (mesh.current) mesh.current.visible = evening > 0;
  });

  if (!lighthouse) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const { footprint } = OBJECT_REGISTRY.lighthouse;
  const footY = (lighthouse.y + footprint.height) * tile;
  // The sprite stands on its footprint's bottom edge, centred: the lamp is this far up and across.
  const lampX = (lighthouse.x + footprint.width / 2) * tile - LIGHTHOUSE_SPRITE.width / 2;
  const lampY = footY - LIGHTHOUSE_SPRITE.height + LIGHTHOUSE_LAMP_AT.y;
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[
        lampX + LIGHTHOUSE_LAMP_AT.x,
        worldYFromMapPx(lampY),
        standingSpriteZ(footY) + IN_FRONT,
      ]}
      visible={false}
    />
  );
}
