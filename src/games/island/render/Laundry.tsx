import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type JSX } from 'react';
import type { Mesh } from 'three';
import type { SpriteAtlas } from '@/shared/render/spriteAtlas';
import { LAUNDRY_FRAME_COUNT, LAUNDRY_KEY, LAUNDRY_WASH_KEYS } from '../assets/paintLaundry';
import { ISLAND_CONFIG } from '../core/config';
import type { GameState } from '../core/game/gameState';
import { OBJECT_REGISTRY } from '../core/world/objects';
import type { LightingUniforms } from './lighting';
import { createSpriteGeometry } from './spriteGeometry';
import { createSpriteMaterial, setAnimationFrame, showAnimationFrameAt } from './spriteMaterial';
import { standingSpriteZ, worldYFromMapPx } from './worldSpace';

/** Washing sways in the breeze at this pace. */
const SWAY_FRAME_SECONDS = 0.4;
/** The washing hangs just in front of its line's posts and rope. */
const IN_FRONT = 0.001;

interface LaundryProps {
  readonly state: GameState;
  readonly atlas: SpriteAtlas;
  readonly lighting: LightingUniforms;
  /** False in the rain: what's still on the line hangs still (wet). */
  readonly isBreezy: () => boolean;
}

/**
 * The washing on each line (the line itself is a world object): all of it,
 * half (the sheet taken in), or none, as the keeper takes it in or hangs it
 * out (`GameState.laundry`). It sways in the breeze, and hangs still in rain.
 */
export function Laundry({ state, atlas, lighting, isBreezy }: LaundryProps): JSX.Element {
  const full = useMemo(() => createSpriteGeometry(atlas.frame(LAUNDRY_WASH_KEYS.full)), [atlas]);
  const half = useMemo(() => createSpriteGeometry(atlas.frame(LAUNDRY_WASH_KEYS.half)), [atlas]);
  const material = useMemo(() => createSpriteMaterial(atlas.texture, lighting), [atlas, lighting]);
  useEffect(() => () => full.dispose(), [full]);
  useEffect(() => () => half.dispose(), [half]);
  useEffect(() => () => material.dispose(), [material]);
  const meshes = useRef<(Mesh | null)[]>([]);

  // Where each line's washing goes: exactly over its line's sprite.
  const places = useMemo(() => {
    const tile = ISLAND_CONFIG.map.tileSizePx;
    const frame = atlas.frame(LAUNDRY_KEY);
    return state.laundry.map(({ object }) => {
      const { footprint } = OBJECT_REGISTRY[object.kind];
      const bottom = (object.y + footprint.height) * tile;
      return {
        x: (object.x + footprint.width / 2) * tile,
        y: worldYFromMapPx(bottom) + frame.height / 2,
        z: standingSpriteZ(bottom) + IN_FRONT,
      };
    });
  }, [state, atlas]);

  useFrame(({ clock }) => {
    if (isBreezy()) {
      showAnimationFrameAt(material, clock.elapsedTime, SWAY_FRAME_SECONDS, LAUNDRY_FRAME_COUNT);
    } else {
      setAnimationFrame(material, 0);
    }
    state.laundry.forEach((line, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      mesh.visible = line.stage > 0;
      const geometry = line.stage === 2 ? full : half;
      if (mesh.visible && mesh.geometry !== geometry) mesh.geometry = geometry;
    });
  });

  return (
    <group>
      {places.map((place, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={full}
          material={material}
          position={[place.x, place.y, place.z]}
        />
      ))}
    </group>
  );
}
