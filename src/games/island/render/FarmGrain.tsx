import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { GRAIN_KEY } from '../assets/paintRunProps';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { World } from '../core/world/world';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial } from './spriteMaterial';
import { GROUND_DECAL_Z, worldYFromMapPx } from './worldSpace';

interface FarmGrainProps {
  readonly world: World;
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The grain Old Tom scatters, on the ground beside the trough, while there is some left. */
export function FarmGrain({ world, state, atlas, lighting }: FarmGrainProps): JSX.Element | null {
  const trough = useMemo(() => world.objects.find((o) => o.kind === 'feed_trough'), [world]);
  const geometry = useMemo(() => createSpriteGeometry(atlas.frame(GRAIN_KEY)), [atlas]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    if (mesh.current) mesh.current.visible = state.farm.grainSeconds > 0;
  });

  if (!trough) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  // On the tile beside the trough, inside the run (where the hens come to peck).
  const x = trough.x * tile - tile / 2;
  const y = worldYFromMapPx((trough.y + 0.5) * tile);
  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[x, y, GROUND_DECAL_Z]}
      visible={false}
    />
  );
}
