import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { SHADOW_KEYS } from '../assets/paintShadows';
import { SNOWMAN_KEY, SNOWMAN_STAGES } from '../assets/paintSnowman';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createShadowMaterial, createSpriteMaterial, setAnimationFrame } from './spriteMaterial';
import { SHADOW_Z, standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** It stands this far above its tile's bottom edge (map pixels). */
const FOOT_UP_PX = 3;

interface SnowmanProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
}

/** The kid's snowman in the play field: as far built as it is (and melting away after winter). */
export function Snowman({ state, atlas, lighting }: SnowmanProps): JSX.Element | null {
  const snowman = state.playmates?.snowman ?? null;
  const frame = atlas.frame(SNOWMAN_KEY);
  const geometry = useMemo(() => createSpriteGeometry(frame), [frame]);
  const shadowGeometry = useMemo(
    () => createSpriteGeometry(atlas.frame(SHADOW_KEYS.medium)),
    [atlas],
  );
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  const shadowMaterial = useMemo(
    () => createShadowMaterial(atlas.texture, lighting),
    [atlas, lighting],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => shadowGeometry.dispose(), [shadowGeometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => shadowMaterial.dispose(), [shadowMaterial]);
  const mesh = useRef<Mesh>(null);
  const shadow = useRef<Mesh>(null);

  useFrame(() => {
    if (!snowman || !mesh.current || !shadow.current) return;
    const shown = snowman.size > 0;
    mesh.current.visible = shown;
    shadow.current.visible = shown;
    // A stage for each part: base, body, head, the finishing touches (melting goes back down).
    const stage = Math.min(
      SNOWMAN_STAGES - 1,
      Math.max(0, Math.ceil(snowman.size * SNOWMAN_STAGES) - 1),
    );
    setAnimationFrame(material, stage);
  });

  if (!snowman) return null;
  const tile = ISLAND_CONFIG.map.tileSizePx;
  const width = state.world.width;
  const x = ((snowman.spot % width) + 0.5) * tile;
  const footY = (Math.floor(snowman.spot / width) + 1) * tile - FOOT_UP_PX;
  return (
    <group>
      <mesh
        ref={shadow}
        geometry={shadowGeometry}
        material={shadowMaterial}
        position={[x + 1, worldYFromMapPx(footY), SHADOW_Z]}
        visible={false}
      />
      <mesh
        ref={mesh}
        geometry={geometry}
        material={material}
        position={[x, worldYFromMapPx(footY) + frame.height / 2, standingSpriteZ(footY)]}
        visible={false}
      />
    </group>
  );
}
